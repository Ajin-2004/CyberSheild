import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, query, where, limit } from 'firebase/firestore';
import { auth, db, googleProvider, testFirestoreConnection, handleFirestoreError, OperationType } from './firebase';
import { createDemoWorkspace, createFreshWorkspace } from './seedData';
import { resolvePermission } from './permissionEngine';
import { verifyExactWorkEmailAccess } from './authPolicy';
import type {
  Employee,
  Organisation,
  PermissionAction,
  PermissionModule,
  WorkspaceState,
} from '../types';

export interface PlatformOrgSummary {
  id: string;
  displayName: string;
  legalName: string;
  ownerEmail: string;
  plan: Organisation['plan'];
  status: Organisation['status'];
  employeeCount: number;
  assetCount: number;
  createdAt: string;
  isDemo?: boolean;
}

interface RegisterCompanyPayload {
  legalName: string;
  displayName: string;
  email: string;
  website: string;
  industry: string;
  companySize: string;
  country: string;
  state: string;
  city: string;
  address: string;
  contactNumber: string;
  description: string;
  ownerName: string;
  ownerEmail: string;
  ownerDesignation: string;
  ownerDepartment: string;
  ownerPhone: string;
  ownerPassword: string;
}

interface CredentialRecord {
  orgId: string;
  email: string;
  username: string;
  passwordHash: string;
}

interface WorkspaceContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  sessionMode: 'none' | 'demo' | 'firebase' | 'credentials' | 'platform_admin';
  workspace: WorkspaceState | null;
  currentEmployee: Employee | null;
  platformOrgs: PlatformOrgSummary[];
  authError: string | null;
  clearAuthError: () => void;
  hasPermission: (module: PermissionModule, action: PermissionAction) => boolean;
  explainPermission: (module: PermissionModule, action: PermissionAction) => ReturnType<typeof resolvePermission>;
  enterDemoWorkspace: () => void;
  enterPlatformAdmin: () => void;
  signInWithGoogleExactEmail: () => Promise<boolean>;
  signInWithCredentials: (identifier: string, password: string) => Promise<boolean>;
  registerCompany: (payload: RegisterCompanyPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  updateWorkspace: (
    updater: (prev: WorkspaceState) => WorkspaceState,
    audit?: { action: string; resource: string; previousValue?: string; newValue?: string },
  ) => void;
  registerEmployeePassword: (email: string, username: string, orgId: string, password: string) => Promise<void>;
  togglePlatformOrgStatus: (orgId: string) => void;
  updatePlatformOrgPlan: (orgId: string, plan: Organisation['plan']) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const LOCAL_ORGS_KEY = 'cybershield_registered_orgs_v1';
const LOCAL_CREDS_KEY = 'cybershield_credentials_v1';
const ACTIVE_SESSION_KEY = 'cybershield_active_session_v1';
const DEMO_SNAPSHOT_KEY = 'cybershield_demo_snapshot_v1';

interface PersistedSession {
  mode: 'demo' | 'credentials' | 'platform_admin';
  orgId: string;
  employeeId: string;
}

function loadActiveSession(): PersistedSession | null {
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_SESSION_KEY);
    return raw ? (JSON.parse(raw) as PersistedSession) : null;
  } catch {
    return null;
  }
}

function saveActiveSession(session: PersistedSession | null) {
  try {
    if (!session) {
      window.sessionStorage.removeItem(ACTIVE_SESSION_KEY);
    } else {
      window.sessionStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

function loadDemoSnapshot(): WorkspaceState {
  try {
    const raw = window.sessionStorage.getItem(DEMO_SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as WorkspaceState) : createDemoWorkspace();
  } catch {
    return createDemoWorkspace();
  }
}

function saveDemoSnapshot(snapshot: WorkspaceState) {
  try {
    window.sessionStorage.setItem(DEMO_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage errors
  }
}

function loadLocalOrgs(): Record<string, WorkspaceState> {
  try {
    const raw = window.localStorage.getItem(LOCAL_ORGS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, WorkspaceState>) : {};
  } catch {
    return {};
  }
}

function saveLocalOrgs(orgs: Record<string, WorkspaceState>) {
  try {
    window.localStorage.setItem(LOCAL_ORGS_KEY, JSON.stringify(orgs));
  } catch {
    // ignore storage quota failures
  }
}

function loadLocalCreds(): CredentialRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_CREDS_KEY);
    return raw ? (JSON.parse(raw) as CredentialRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCreds(creds: CredentialRecord[]) {
  try {
    window.localStorage.setItem(LOCAL_CREDS_KEY, JSON.stringify(creds));
  } catch {
    // ignore
  }
}

function makeSlugId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionMode, setSessionMode] = useState<WorkspaceContextValue['sessionMode']>('none');
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [currentEmployeeId, setCurrentEmployeeId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [registeredOrgs, setRegisteredOrgs] = useState<Record<string, WorkspaceState>>(() => loadLocalOrgs());
  const [demoSnapshot, setDemoSnapshot] = useState<WorkspaceState>(() => loadDemoSnapshot());

  // Restore non-Firebase active session across reloads / direct route visits
  useEffect(() => {
    const saved = loadActiveSession();
    if (!saved) return;
    if (saved.mode === 'demo' || saved.mode === 'platform_admin') {
      const snap = loadDemoSnapshot();
      setSessionMode(saved.mode);
      setWorkspace(snap);
      setCurrentEmployeeId(
        snap.employees.some((e) => e.id === saved.employeeId) ? saved.employeeId : snap.employees[0]?.id ?? null,
      );
      return;
    }
    if (saved.mode === 'credentials') {
      const orgs = loadLocalOrgs();
      const target = orgs[saved.orgId];
      if (target) {
        setSessionMode('credentials');
        setWorkspace(target);
        setCurrentEmployeeId(
          target.employees.some((e) => e.id === saved.employeeId) ? saved.employeeId : target.employees[0]?.id ?? null,
        );
      } else {
        saveActiveSession(null);
      }
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const persistToFirestoreIfConnected = useCallback(
    async (next: WorkspaceState, mode: WorkspaceContextValue['sessionMode']) => {
      if (mode !== 'firebase' || !auth.currentUser) return;
      const orgId = next.org.id;
      try {
        await setDoc(doc(db, 'orgs', orgId), {
          id: next.org.id,
          legalName: next.org.legalName,
          displayName: next.org.displayName,
          email: next.org.email,
          website: next.org.website,
          industry: next.org.industry,
          companySize: next.org.companySize,
          country: next.org.country,
          state: next.org.state,
          city: next.org.city,
          address: next.org.address,
          contactNumber: next.org.contactNumber,
          description: next.org.description,
          ownerUid: next.org.ownerUid,
          plan: next.org.plan,
          status: next.org.status,
          onboardingCompleted: next.org.onboardingCompleted,
          createdAt: next.org.createdAt,
          updatedAt: next.org.updatedAt,
        });
        await setDoc(doc(db, 'orgs', orgId, 'state', 'workspace'), {
          orgId,
          updatedAt: next.org.updatedAt,
          payload: next,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `orgs/${orgId}/state/workspace`);
      }
    },
    [],
  );

  const currentEmployee = useMemo(() => {
    if (!workspace) return null;
    return workspace.employees.find((e) => e.id === currentEmployeeId) ?? workspace.employees[0] ?? null;
  }, [workspace, currentEmployeeId]);

  const explainPermission = useCallback(
    (module: PermissionModule, action: PermissionAction) => {
      if (sessionMode === 'platform_admin') {
        return { allowed: true, source: 'role_permission' as const, reason: 'Platform Super Administrator.' };
      }
      if (!workspace || !currentEmployee) {
        return { allowed: false, source: 'deny_by_default' as const, reason: 'Not authenticated.' };
      }
      const role = workspace.roles.find((r) => r.id === currentEmployee.roleId);
      return resolvePermission({
        employee: currentEmployee,
        role,
        org: workspace.org,
        overrides: workspace.overrides,
        module,
        action,
      });
    },
    [workspace, currentEmployee, sessionMode],
  );

  const hasPermission = useCallback(
    (module: PermissionModule, action: PermissionAction) => explainPermission(module, action).allowed,
    [explainPermission],
  );

  const updateWorkspace = useCallback(
    (
      updater: (prev: WorkspaceState) => WorkspaceState,
      audit?: { action: string; resource: string; previousValue?: string; newValue?: string },
    ) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        let next = updater(prev);
        const now = new Date().toISOString();
        next = {
          ...next,
          org: { ...next.org, updatedAt: now },
        };
        if (audit) {
          const actor = prev.employees.find((e) => e.id === currentEmployeeId) ?? prev.employees[0];
          next = {
            ...next,
            auditLogs: [
              {
                id: makeSlugId('aud'),
                orgId: prev.org.id,
                actorEmail: actor?.email || prev.org.ownerEmail,
                actorName: actor?.fullName || 'System',
                action: audit.action,
                resource: audit.resource,
                previousValue: audit.previousValue,
                newValue: audit.newValue,
                timestamp: now,
              },
              ...next.auditLogs,
            ].slice(0, 500),
          };
        }

        if (sessionMode === 'demo') {
          setDemoSnapshot(next);
          saveDemoSnapshot(next);
        } else {
          setRegisteredOrgs((all) => {
            const updated = { ...all, [next.org.id]: next };
            saveLocalOrgs(updated);
            return updated;
          });
          if (sessionMode === 'firebase') {
            void persistToFirestoreIfConnected(next, sessionMode);
          }
        }

        return next;
      });
    },
    [currentEmployeeId, sessionMode, persistToFirestoreIfConnected],
  );

  const enterDemoWorkspace = useCallback(() => {
    setAuthError(null);
    const empId = demoSnapshot.employees[0].id;
    setSessionMode('demo');
    setWorkspace(demoSnapshot);
    setCurrentEmployeeId(empId);
    saveDemoSnapshot(demoSnapshot);
    saveActiveSession({ mode: 'demo', orgId: demoSnapshot.org.id, employeeId: empId });
  }, [demoSnapshot]);

  const enterPlatformAdmin = useCallback(() => {
    setAuthError(null);
    const empId = demoSnapshot.employees[0].id;
    setSessionMode('platform_admin');
    setWorkspace(demoSnapshot);
    setCurrentEmployeeId(empId);
    saveActiveSession({ mode: 'platform_admin', orgId: demoSnapshot.org.id, employeeId: empId });
  }, [demoSnapshot]);

  const signInWithGoogleExactEmail = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const email = cred.user.email?.toLowerCase();
      if (!email || !cred.user.emailVerified) {
        setAuthError('Your Google account email must be verified before signing in.');
        return false;
      }

      // Check Firestore for an organisation owned by this user
      const q = query(collection(db, 'orgs'), where('ownerUid', '==', cred.user.uid), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const orgDoc = snap.docs[0];
        const stateSnap = await getDoc(doc(db, 'orgs', orgDoc.id, 'state', 'workspace'));
        if (stateSnap.exists()) {
          const payload = stateSnap.data().payload as WorkspaceState;
          const match = verifyExactWorkEmailAccess(payload.employees, email);
          if (!match.allowed || !match.employee) {
            setAuthError(match.reason);
            return false;
          }
          setSessionMode('firebase');
          setWorkspace(payload);
          setCurrentEmployeeId(match.employee.id);
          return true;
        }
      }

      // Check local registered organisations for EXACT email match (never domain-only!)
      const allOrgs = Object.values(loadLocalOrgs());
      for (const candidate of allOrgs) {
        const match = verifyExactWorkEmailAccess(candidate.employees, email);
        if (match.allowed && match.employee) {
          setSessionMode('firebase');
          setWorkspace(candidate);
          setCurrentEmployeeId(match.employee.id);
          return true;
        }
      }

      setAuthError(
        `Signed in as ${email}, but this exact email is not registered with any CyberShield organisation. Register a company first or ask your administrator to invite this exact work email.`,
      );
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google sign-in failed.';
      setAuthError(message);
      return false;
    }
  }, []);

  const registerEmployeePassword = useCallback(
    async (email: string, username: string, orgId: string, password: string) => {
      const resp = await fetch('/api/auth/hash-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!resp.ok) {
        const err = (await resp.json()) as { error?: string };
        throw new Error(err.error || 'Could not hash password on server.');
      }
      const { passwordHash } = (await resp.json()) as { passwordHash: string };
      const existing = loadLocalCreds().filter(
        (c) => !(c.orgId === orgId && (c.email === email.toLowerCase() || c.username === username.toLowerCase())),
      );
      existing.push({
        orgId,
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        passwordHash,
      });
      saveLocalCreds(existing);
    },
    [],
  );

  const signInWithCredentials = useCallback(
    async (identifier: string, password: string): Promise<boolean> => {
      setAuthError(null);
      const id = identifier.trim().toLowerCase();
      if (!id || !password) {
        setAuthError('Enter your registered work email (or username) and password.');
        return false;
      }

      const creds = loadLocalCreds();
      const matchedCred = creds.find((c) => c.email === id || c.username === id);
      if (!matchedCred) {
        setAuthError(
          'Invalid credentials. Ensure your exact work email or assigned username has been registered by your administrator.',
        );
        return false;
      }

      const verifyResp = await fetch('/api/auth/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, storedHash: matchedCred.passwordHash }),
      });
      const verifyData = (await verifyResp.json()) as { valid?: boolean };
      if (!verifyResp.ok || !verifyData.valid) {
        setAuthError('Invalid email/username or password.');
        return false;
      }

      const allOrgs = loadLocalOrgs();
      const targetOrg = allOrgs[matchedCred.orgId];
      if (!targetOrg) {
        setAuthError('Associated organisation workspace could not be found.');
        return false;
      }

      const match = verifyExactWorkEmailAccess(targetOrg.employees, matchedCred.email);
      if (!match.allowed || !match.employee) {
        setAuthError(match.reason);
        return false;
      }

      const now = new Date().toISOString();
      const updatedOrg: WorkspaceState = {
        ...targetOrg,
        employees: targetOrg.employees.map((e) =>
          e.id === match.employee!.id ? { ...e, lastLoginAt: now } : e,
        ),
        auditLogs: [
          {
            id: makeSlugId('aud'),
            orgId: targetOrg.org.id,
            actorEmail: match.employee.email,
            actorName: match.employee.fullName,
            action: 'LOGIN_SUCCEEDED',
            resource: `Method: ${id.includes('@') ? 'Work Email' : 'Username'}`,
            timestamp: now,
          },
          ...targetOrg.auditLogs,
        ],
      };

      const updatedAll = { ...allOrgs, [updatedOrg.org.id]: updatedOrg };
      setRegisteredOrgs(updatedAll);
      saveLocalOrgs(updatedAll);
      setSessionMode('credentials');
      setWorkspace(updatedOrg);
      setCurrentEmployeeId(match.employee.id);
      saveActiveSession({ mode: 'credentials', orgId: updatedOrg.org.id, employeeId: match.employee.id });
      return true;
    },
    [],
  );

  const registerCompany = useCallback(
    async (payload: RegisterCompanyPayload): Promise<boolean> => {
      setAuthError(null);
      try {
        const orgId = makeSlugId('org');
        const now = new Date().toISOString();
        const renewalDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        const ownerUid = auth.currentUser?.uid || makeSlugId('uid');

        const org: Organisation = {
          id: orgId,
          legalName: payload.legalName.trim(),
          displayName: payload.displayName.trim(),
          email: payload.email.trim().toLowerCase(),
          website: payload.website.trim(),
          industry: payload.industry,
          companySize: payload.companySize,
          country: payload.country.trim(),
          state: payload.state.trim(),
          city: payload.city.trim(),
          address: payload.address.trim(),
          contactNumber: payload.contactNumber.trim(),
          description: payload.description.trim(),
          ownerUid,
          ownerEmail: payload.ownerEmail.trim().toLowerCase(),
          plan: 'trial',
          status: 'active',
          securityObjectives: [],
          onboardingCompleted: false,
          restrictedModules: [],
          aiAssessmentsUsedThisMonth: 0,
          reportsGeneratedThisMonth: 0,
          storageUsedMb: 0,
          renewalDate,
          createdAt: now,
          updatedAt: now,
        };

        const fresh = createFreshWorkspace(
          org,
          payload.ownerName.trim(),
          payload.ownerDesignation.trim(),
          payload.ownerDepartment.trim(),
          payload.ownerPhone.trim(),
        );

        const ownerEmp = fresh.employees[0];
        await registerEmployeePassword(ownerEmp.email, ownerEmp.username, orgId, payload.ownerPassword);

        const all = { ...loadLocalOrgs(), [orgId]: fresh };
        setRegisteredOrgs(all);
        saveLocalOrgs(all);

        const mode = auth.currentUser?.emailVerified ? 'firebase' : 'credentials';
        setSessionMode(mode);
        setWorkspace(fresh);
        setCurrentEmployeeId(ownerEmp.id);
        if (mode === 'credentials') {
          saveActiveSession({ mode: 'credentials', orgId: fresh.org.id, employeeId: ownerEmp.id });
        }

        if (mode === 'firebase') {
          await persistToFirestoreIfConnected(fresh, mode);
        }
        return true;
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : 'Company registration failed.');
        return false;
      }
    },
    [registerEmployeePassword, persistToFirestoreIfConnected],
  );

  const logout = useCallback(async () => {
    setSessionMode('none');
    setWorkspace(null);
    setCurrentEmployeeId(null);
    setAuthError(null);
    saveActiveSession(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  const platformOrgs: PlatformOrgSummary[] = useMemo(() => {
    const items: PlatformOrgSummary[] = [
      {
        id: demoSnapshot.org.id,
        displayName: demoSnapshot.org.displayName,
        legalName: demoSnapshot.org.legalName,
        ownerEmail: demoSnapshot.org.ownerEmail,
        plan: demoSnapshot.org.plan,
        status: demoSnapshot.org.status,
        employeeCount: demoSnapshot.employees.length,
        assetCount: demoSnapshot.assets.length,
        createdAt: demoSnapshot.org.createdAt,
        isDemo: true,
      },
    ];
    for (const st of Object.values(registeredOrgs)) {
      items.push({
        id: st.org.id,
        displayName: st.org.displayName,
        legalName: st.org.legalName,
        ownerEmail: st.org.ownerEmail,
        plan: st.org.plan,
        status: st.org.status,
        employeeCount: st.employees.length,
        assetCount: st.assets.length,
        createdAt: st.org.createdAt,
      });
    }
    return items;
  }, [demoSnapshot, registeredOrgs]);

  const togglePlatformOrgStatus = useCallback((orgId: string) => {
    if (orgId === demoSnapshot.org.id) {
      setDemoSnapshot((prev) => ({
        ...prev,
        org: { ...prev.org, status: prev.org.status === 'active' ? 'suspended' : 'active' },
      }));
      return;
    }
    setRegisteredOrgs((prev) => {
      const target = prev[orgId];
      if (!target) return prev;
      const updated = {
        ...prev,
        [orgId]: {
          ...target,
          org: { ...target.org, status: target.org.status === 'active' ? ('suspended' as const) : ('active' as const) },
        },
      };
      saveLocalOrgs(updated);
      return updated;
    });
  }, [demoSnapshot.org.id]);

  const updatePlatformOrgPlan = useCallback((orgId: string, plan: Organisation['plan']) => {
    if (orgId === demoSnapshot.org.id) {
      setDemoSnapshot((prev) => ({ ...prev, org: { ...prev.org, plan } }));
      return;
    }
    setRegisteredOrgs((prev) => {
      const target = prev[orgId];
      if (!target) return prev;
      const updated = {
        ...prev,
        [orgId]: { ...target, org: { ...target.org, plan } },
      };
      saveLocalOrgs(updated);
      return updated;
    });
  }, [demoSnapshot.org.id]);

  const value: WorkspaceContextValue = {
    authReady,
    firebaseUser,
    sessionMode,
    workspace,
    currentEmployee,
    platformOrgs,
    authError,
    clearAuthError: () => setAuthError(null),
    hasPermission,
    explainPermission,
    enterDemoWorkspace,
    enterPlatformAdmin,
    signInWithGoogleExactEmail,
    signInWithCredentials,
    registerCompany,
    logout,
    updateWorkspace,
    registerEmployeePassword,
    togglePlatformOrgStatus,
    updatePlatformOrgPlan,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
