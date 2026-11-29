// Contracts for the JSON written by pipeline/export.py. One type per file.

export type Status = 'recovered' | 'recovering' | 'stalled' | 'worse'
export type Tier = 'high' | 'elevated' | 'contained'
export type Iso3 = string

export interface Triangle {
  baseline: number
  depth: number
  trough: number // index into quarters
  area: number
  unrecovered: number
  quarters_to_recover: number | null
  status: Status
  series: number[]
}

export interface LedgerCountry { iso3: Iso3; name: string; income_group: string; ed: Triangle; wait: Triangle }
export interface LedgerRegion { id: string; name: string; iso3: Iso3; ed: Triangle; wait: Triangle }
export interface LedgerData {
  quarters: string[]
  countries: LedgerCountry[]
  regions: LedgerRegion[]
  headline: { regions_ed_within_1pt_of_2019: number; regions_wait_within_5pct_of_2019: number; country_status_counts: Record<'ed' | 'wait', Partial<Record<Status, number>>> }
}

export interface Coef { term: string; label: string; coef: number; lo: number; hi: number; p: number }
export interface LoopModel { outcome: string; n: number; coefficients: Coef[]; stability: Record<string, { min: number; max: number; sign_stable: boolean }> }
export interface LoopData {
  within_region: Record<'burnout_wait' | 'burnout_ed' | 'vacancy_burnout' | 'vacancy_wait' | 'vacancy_ed' | 'vacancy_burnout_overall', number>
  lead_lag: { key: string; label: string; r: number; n: number }[]
  models: { wait: LoopModel; ed: LoopModel }
  recovery: { correlations: { key: string; label: string; r: number }[]; points: ({ iso3: Iso3; share: number } & Record<string, number | string>)[] }
  scatter: { v: number; b: number; y: number; c: Iso3; r: string }[]
  recruitment: { year: number; by_income_group: { group: string; weighted: number; mean: number }[]; countries: { iso3: Iso3; name: string; income_group: string; share: number }[]; mean_abs_change_2019_2024: number }
}

export type ComponentKey = 'wait' | 'ed' | 'icu' | 'burnout' | 'vacancy'
export type Components = Record<ComponentKey, number>
export interface LoadEntity { iso3: Iso3; name: string; now: Components; cumulative: Components; load: number; tier: Tier }
export interface LoadData {
  components: { key: ComponentKey; label: string }[]
  default_weights: Components
  tier_thresholds: { elevated_above: number; high_above: number }
  countries: (LoadEntity & { yearly: ({ year: number } & Components)[] })[]
  regions: (LoadEntity & { id: string })[]
  sensitivity: { top5: Iso3[]; max_rank_shift: number; passes: boolean }
}

export interface ModelDesign { label: string; mae: { persistence: number; linear: number; boosted: number }; best: string; beats_persistence: boolean; improvement_vs_persistence: number; train_rows: number; test_rows: number; train_targets: string; test_targets: string }
export interface ModelScore extends Omit<ModelDesign, 'label'> { holdout_2024: { id: string; actual: number; persistence: number; model: number }[]; designs: ModelDesign[] }
export interface ModelChecks { shap_additivity_max_error: number; train_target_years: number[]; test_target_years: number[]; no_overlap: boolean; deterministic: boolean; forecasts_finite: boolean; expected_value: number }
export interface WatchEntry { id: string; name: string; iso3: Iso3; now: number; next: number; change: number; driver: string | null; sentence: string }
export interface EarlyWarningData {
  model_card: { model: string; rows: string; features: string[]; validation: string; wait: ModelScore; ed: ModelScore; explain: string; seed: number }
  importance: Record<'wait' | 'ed', { feature: string; value: number }[]>
  checks: Record<'wait' | 'ed', ModelChecks>
  watch: { year: number; wait_rise: WatchEntry[]; ed_fall: WatchEntry[] }
  regions: { id: string; name: string; iso3: Iso3; rank: number; wait_2024: number; wait_2025: number; ed_2024: number; ed_2025: number; drivers: { feature: string; push: number }[] }[]
}

export type InputKey = 'health_spend_per_capita_usd' | 'doctors_per_1000' | 'nurses_per_1000' | 'beds_per_1000'
export interface FrontierCountry {
  iso3: Iso3; name: string; income_group: string; score: number; score_within: number; peers: Iso3[]; peers_within: Iso3[]
  spend: number; output_score: number; inputs: Record<InputKey, number>; slack: Record<InputKey, number>
}
export interface FrontierData {
  year: number
  inputs: { key: InputKey; label: string }[]
  countries: FrontierCountry[]
  frontier_global: { x: number; y: number }[]
  frontier_within: Record<string, { x: number; y: number }[]>
  efficient_global: number; efficient_within: number; efficient_global_three_outputs: number
  robustness: { dropped: string; r: number; efficient: number }[]
  trend: { year: number; mean: number; efficient: number }[]
}

export interface Factor {
  key: 'waste_kg' | 'energy_kwh' | 'water_l' | 'carbon_kg'; label: string; unit: string; value: number; value_lower_income?: number
  sources: { name: string; year: number; url: string; note: string }[]
}
export interface WasteCountry {
  iso3: Iso3; name: string; income_group: string; beds: number; admissions: number; total_bed_days: number
  readmission_bed_days: number; excess_stay_bed_days: number; avoidable_bed_days: number; avoidable_share: number; peer_los: number; flag: string | null
}
export interface CostSource { name: string; year: number; url: string; note: string }
export interface CostRange { currency: 'GBP' | 'USD'; low: number; high: number; per_day_low: number; per_day_high: number; price_year?: number; lower_bound?: boolean }
export interface ConsumptionRow {
  iso3: Iso3; name: string; year: number; avoidable_bed_days: number; beds_worth: number
  hazardous_waste_t: number; co2e_t: number; co2e_t_high: number; cost: { who: CostRange | null; nhs?: CostRange }
}
export interface WasteData {
  year: number; occupancy_default: number; factors: Factor[]
  peer_benchmarks: { income_group: string; readmission_p25: number; los_p25: number }[]
  countries: WasteCountry[]
  costs: {
    uk: { currency: 'GBP'; low: number; high: number; low_source: CostSource; high_source: CostSource }
    who: { currency: 'USD'; price_year: number; lower_bound: boolean; source: CostSource }
  }
  consumption: ConsumptionRow[]
}

export interface RobustCheck {
  key: string; label: string; placebo: boolean
  permutation: { r: number; p_two_sided: number; p_one_sided: number; as_strong: number; n: number; null_hist: number[]; null_edges: number[] }
  bootstrap: { lo: number; hi: number; excludes_zero: boolean; n: number }
}
export interface RobustnessData {
  countries: number; seed: number; checks: RobustCheck[]
  direction: { waits_then_burnout: number; burnout_then_waits: number; difference: number; lo: number; hi: number; excludes_zero: boolean; pairs: number; regions: number; n: number }
  leave_one_out: { min: number; min_without: string; max: number; max_without: string; all_positive: boolean; rows: { iso3: Iso3; name: string; r: number }[] }
  uk_check: UkCheck
}
type DriverR = Record<'vacancy_rise' | 'burnout_rise' | 'spend_level' | 'beds_change', number>
export interface RegionTest { n: number; drivers: Record<keyof DriverR, { r: number; p_two_sided: number; as_strong: number; lo: number; hi: number; excludes_zero: boolean }> }
export interface UkCheck {
  country_weighted: { all: DriverR; without_gbr: DriverR; n: number }
  country_unweighted: { all: DriverR; without_gbr: DriverR; n: number }
  region: RegionTest; region_without_gbr: RegionTest
  fe_vacancy: { coef: number; p: number; coef_without_gbr: number; p_without_gbr: number; loo_min: number; loo_min_without: string; loo_min_p: number; loo_max: number; loo_max_without: string; loo_max_p: number; loo_all_p_below_05: boolean }
}

export interface ArchetypeGroup { id: number; name: string; prescription: string; members: Iso3[]; profile: Record<string, number>; means: Record<string, number> }
export interface ArchetypesData { k: number; silhouette: Record<string, number>; features: { key: string; label: string }[]; groups: ArchetypeGroup[]; countries: Record<Iso3, number> }

export type Lever = 'vacancy_rate_pct' | 'nurses_per_1000' | 'beds_per_1000'
export interface CoefRange { coef: number; lo: number; hi: number; p: number }
export interface SimCountry { iso3: Iso3; name: string; income_group: string; population_thousands: number; wait: number; ed: number; vacancy: number; nurses: number; beds: number; admissions: number }
export interface SimulatorData {
  coefficients: Record<'wait' | 'ed', Record<Lever, CoefRange>>
  beds_gate: { wait_benefit: boolean; ed_benefit: boolean; note: string }
  occupancy: number
  factors: { key: Factor['key']; label: string; unit: string; value: number; value_lower_income: number }[]
  countries: SimCountry[]
}

export interface SummaryCountry { iso3: Iso3; name: string; income_group: string; ed_status: Status; wait_status: Status; tier: Tier; archetype: string }
export interface SummaryData {
  headline: {
    ed_low: { quarter: string; value: number; mean_2019: number }
    regions_ed_recovered: number; regions_wait_recovered: number; worse_after_2021: Iso3[]
    uk_wait: Record<'2021' | '2024', number>; wait_by_year: Record<'2019' | '2021' | '2024', number>
    icu: Record<string, number>
  }
  loop: Record<string, number>
  countries: SummaryCountry[]
}

export interface BriefData {
  shock: {
    icu_by_phase: Record<string, number>
    icu_by_country: { iso3: Iso3; name: string; before: number; acute: number }[]
    ed_by_quarter: { q: string; phase: string; v: number }[]
    ed_low: { quarter: string; value: number; mean_2019: number }
    ed_worst_quarter_by_phase: Record<string, number>
    resp_by_quarter: { q: string; phase: string; v: number }[]
    resp_by_phase: Record<string, number>; resp_baseline: number; resp_peak: { quarter: string; value: number }; resp_returned: string | null
    replay: { q: string; phase: string; icu: number; ed: number; wait: number; ed_worse: number; wait_worse: number }[]
  }
  backlog: {
    wait_by_year: { x: number; y: number }[]; change_2019_2021: { iso3: Iso3; change: number }[]
    change_median: number; change_sd: number; countries_similar_change: number; countries_total: number
    nordics_germany_quarterly: { iso3: Iso3; q: string; v: number }[]; excess_left_2024: Record<Iso3, number>
    uk_vs_eu: { year: number; uk: number; eu: number }[]; uk_2019: number
  }
  spending: { uk_mean: number; eu_mean: number; by_year: { year: number; uk: number; eu: number }[] }
  workforce: {
    burnout_by_year: { x: number; y: number }[]; burnout_peak: { year: number; value: number }
    vacancy_burnout_r: number; vacancy_burnout_r_within: number; vacancy_burnout_fit: { slope: number; intercept: number }
    uk_vacancy_mean: number; eu_vacancy_mean: number; vacancy_by_year: { year: number; uk: number; eu: number }[]
    burnout_after_2022: { year: number; uk: number; other_high_income: number }[]
  }
  disease: {
    cvd_by_who: { region: string; year: number; v: number }[]; diabetes_by_who: { region: string; year: number; v: number }[]
    cvd_slope_per_year: Record<string, number>; diabetes_slope_per_year: Record<string, number>
    cancer_by_income: { group: string; year: number; v: number }[]; cancer_slope_per_year: Record<string, number>
  }
  flat: { los_by_year: { x: number; y: number }[]; readmission_by_year: { x: number; y: number }[] }
}

export interface DataFiles {
  summary: SummaryData; ledger: LedgerData; loop: LoopData; load: LoadData; early_warning: EarlyWarningData
  frontier: FrontierData; waste: WasteData; archetypes: ArchetypesData; simulator: SimulatorData; brief_answers: BriefData
  robustness: RobustnessData
}
