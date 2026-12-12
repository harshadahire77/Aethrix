
-- Aethrix Agriculture Voice Crop-Health Log
-- Initial database schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Synthetic farmer records
CREATE TABLE farmers (
    farmer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name TEXT NOT NULL,
    preferred_language TEXT NOT NULL
        CHECK (preferred_language IN ('English', 'Hindi', 'Marathi')),
    village TEXT,
    district TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Crop health reports
CREATE TABLE crop_reports (
    report_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES farmers(farmer_id),

    crop_name TEXT NOT NULL,
    sowing_date DATE,
    growth_stage TEXT,
    symptoms TEXT NOT NULL,

    affected_area_acres NUMERIC(10,2)
        CHECK (affected_area_acres >= 0),

    since_when TEXT,
    transcript TEXT,
    language_code TEXT,

    report_confirmed BOOLEAN DEFAULT FALSE,
    escalation_required BOOLEAN DEFAULT FALSE,
    escalation_status TEXT DEFAULT 'not_required'
        CHECK (escalation_status IN (
            'not_required', 'pending', 'flagged', 'resolved'
        )),

    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Guideline-based escalation rules
CREATE TABLE escalation_rules (
    rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warning_sign TEXT NOT NULL,
    description TEXT NOT NULL,
    severity TEXT NOT NULL
        CHECK (severity IN ('high', 'critical')),
    guideline_name TEXT NOT NULL,
    guideline_url TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Link reports to matched escalation rules
CREATE TABLE report_escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES crop_reports(report_id),
    rule_id UUID NOT NULL REFERENCES escalation_rules(rule_id),
    matched_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(report_id, rule_id)
);

-- Performance indexes
CREATE INDEX idx_reports_farmer
ON crop_reports(farmer_id);

CREATE INDEX idx_reports_escalation
ON crop_reports(escalation_required);

CREATE INDEX idx_escalation_active
ON escalation_rules(is_active);    
