import type { RiskLevel } from '../types';

export interface RiskCalculationResult {
  score: number;
  level: RiskLevel;
  formulaDescription: string;
  methodologyNote: string;
}

/**
 * Deterministic CyberShield illustrative risk methodology:
 * Risk Score = ((Likelihood * 0.30) + (Impact * 0.40) + (Asset Criticality * 0.30)) / 5 * 100
 *
 * Classification:
 * - Low: 0-24
 * - Medium: 25-49
 * - High: 50-74
 * - Critical: 75-100
 */
export function calculateRiskScore(
  likelihood: number,
  impact: number,
  assetCriticality: number,
): RiskCalculationResult {
  const validateInput = (val: number, label: string) => {
    if (!Number.isFinite(val) || val < 1 || val > 5) {
      throw new Error(`${label} must be a number between 1 and 5.`);
    }
  };

  validateInput(likelihood, 'Likelihood');
  validateInput(impact, 'Impact');
  validateInput(assetCriticality, 'Asset Criticality');

  const weighted = likelihood * 0.3 + impact * 0.4 + assetCriticality * 0.3;
  const rawScore = (weighted / 5) * 100;
  const score = Math.round(rawScore * 10) / 10;

  return {
    score,
    level: classifyRiskLevel(score),
    formulaDescription: `((${likelihood} × 0.30) + (${impact} × 0.40) + (${assetCriticality} × 0.30)) / 5 × 100 = ${score}`,
    methodologyNote:
      'CyberShield illustrative internal risk methodology (not an official ISO 27001 or CVSS formula).',
  };
}

export function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
}

export function criticalityToScore(criticality: 'Low' | 'Medium' | 'High' | 'Critical'): number {
  switch (criticality) {
    case 'Critical':
      return 5;
    case 'High':
      return 4;
    case 'Medium':
      return 2;
    case 'Low':
      return 1;
  }
}
