BEGIN;

ALTER TABLE public.assessments
  DROP CONSTRAINT IF EXISTS assessments_questionnaire_check,
  DROP CONSTRAINT IF EXISTS assessments_risk_level_check;

ALTER TABLE public.assessments
  ADD CONSTRAINT assessments_questionnaire_check
    CHECK (questionnaire IN ('PHQ-9', 'GAD-7', 'WHO-5', 'PSS', 'PSS-10', 'ASRS-6')),
  ADD CONSTRAINT assessments_risk_level_check
    CHECK (risk_level IN ('low', 'moderate', 'high', 'critical', 'screen_negative', 'screen_positive'));

COMMIT;
