-- ==============================================================================
-- AGROGUIDE – Smart Pesticide Advisory & Organic Farming Assistant
-- Supabase / PostgreSQL Database Schema (16 Core Tables + Supporting Tables)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    mobile_number VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'farmer' CHECK (role IN ('farmer', 'admin', 'super_admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. farmer_profiles
CREATE TABLE IF NOT EXISTS farmer_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    village VARCHAR(120) NOT NULL,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn')),
    experience_years INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_user_id ON farmer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_state_district ON farmer_profiles(state, district);

-- 3. farms
CREATE TABLE IF NOT EXISTS farms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    state VARCHAR(100),
    district VARCHAR(100),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    total_land_area DOUBLE PRECISION NOT NULL CHECK (total_land_area > 0),
    area_unit VARCHAR(20) NOT NULL DEFAULT 'acres',
    soil_type VARCHAR(80) NOT NULL,
    irrigation_type VARCHAR(80) NOT NULL,
    farming_method VARCHAR(50) NOT NULL CHECK (farming_method IN ('organic', 'conventional', 'integrated', 'in_conversion')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_farms_user_id ON farms(user_id);

-- 4. crops (Master crop reference catalog)
CREATE TABLE IF NOT EXISTS crops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop_name VARCHAR(120) NOT NULL UNIQUE,
    crop_name_kn VARCHAR(150),
    scientific_name VARCHAR(150),
    category VARCHAR(80) NOT NULL,
    season VARCHAR(80) NOT NULL,
    optimal_ph_min DOUBLE PRECISION,
    optimal_ph_max DOUBLE PRECISION,
    typical_duration_days INTEGER,
    common_pests JSONB DEFAULT '[]'::jsonb,
    common_diseases JSONB DEFAULT '[]'::jsonb,
    source_name VARCHAR(255) NOT NULL,
    last_verified_date DATE NOT NULL,
    applicable_region VARCHAR(150) NOT NULL DEFAULT 'India',
    verification_status VARCHAR(40) NOT NULL DEFAULT 'verified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_crops_name ON crops(crop_name);

-- 5. farm_crops (Farmer's active/monitored crops)
CREATE TABLE IF NOT EXISTS farm_crops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
    crop_id UUID REFERENCES crops(id) ON DELETE SET NULL,
    crop_name VARCHAR(120) NOT NULL,
    variety VARCHAR(120) NOT NULL,
    sowing_date DATE NOT NULL,
    expected_harvest_date DATE,
    growth_stage VARCHAR(80) NOT NULL,
    current_condition VARCHAR(80) NOT NULL DEFAULT 'healthy',
    area_allocated DOUBLE PRECISION,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_farm_crops_user_id ON farm_crops(user_id);
CREATE INDEX IF NOT EXISTS idx_farm_crops_farm_id ON farm_crops(farm_id);

-- 6. soil_reports
CREATE TABLE IF NOT EXISTS soil_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
    report_title VARCHAR(200) NOT NULL,
    soil_type VARCHAR(80) NOT NULL,
    farm_location VARCHAR(255) NOT NULL,
    intended_crop VARCHAR(120) NOT NULL,
    file_name VARCHAR(255),
    file_path VARCHAR(500),
    file_mime_type VARCHAR(100),
    extraction_status VARCHAR(40) NOT NULL DEFAULT 'manual',
    completeness_warning TEXT,
    overall_health_score INTEGER,
    summary_report JSONB NOT NULL DEFAULT '{}'::jsonb,
    source_name VARCHAR(255) NOT NULL DEFAULT 'ICAR / Soil Health Card Portal Standards (DAC&FW)',
    last_verified_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_soil_reports_user_id ON soil_reports(user_id);

-- 7. soil_parameters
CREATE TABLE IF NOT EXISTS soil_parameters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soil_report_id UUID NOT NULL REFERENCES soil_reports(id) ON DELETE CASCADE,
    parameter_key VARCHAR(40) NOT NULL,
    parameter_name VARCHAR(100) NOT NULL,
    value DOUBLE PRECISION NOT NULL,
    unit VARCHAR(30) NOT NULL,
    entry_source VARCHAR(20) NOT NULL CHECK (entry_source IN ('extracted', 'manual')),
    status VARCHAR(30) NOT NULL CHECK (status IN ('low', 'optimal', 'high', 'acidic', 'neutral', 'alkaline', 'normal', 'saline')),
    interpretation TEXT NOT NULL,
    reference_range VARCHAR(100)
);
CREATE INDEX IF NOT EXISTS idx_soil_parameters_report_id ON soil_parameters(soil_report_id);

-- 8. advisory_reports
CREATE TABLE IF NOT EXISTS advisory_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
    farm_crop_id UUID REFERENCES farm_crops(id) ON DELETE SET NULL,
    crop_name VARCHAR(120) NOT NULL,
    crop_variety VARCHAR(120),
    growth_stage VARCHAR(80) NOT NULL,
    observed_pest_or_disease VARCHAR(200) NOT NULL,
    symptoms TEXT NOT NULL,
    pest_severity VARCHAR(40) NOT NULL CHECK (pest_severity IN ('low', 'moderate', 'high', 'critical')),
    farm_location VARCHAR(255) NOT NULL,
    soil_type VARCHAR(80),
    previous_pesticide_usage TEXT,
    farming_preference VARCHAR(40) NOT NULL CHECK (farming_preference IN ('organic', 'conventional', 'ipm_balanced')),
    advisory_payload JSONB NOT NULL,
    chemical_verification_status VARCHAR(50) NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    applicable_region VARCHAR(150) NOT NULL DEFAULT 'India',
    last_verified_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_advisory_reports_user_id ON advisory_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_advisory_reports_crop ON advisory_reports(crop_name);

-- 9. pesticide_products (Master verified pesticide catalog)
CREATE TABLE IF NOT EXISTS pesticide_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_name VARCHAR(200) NOT NULL,
    active_ingredient VARCHAR(200) NOT NULL,
    formulation VARCHAR(80) NOT NULL,
    category VARCHAR(60) NOT NULL CHECK (category IN ('insecticide', 'fungicide', 'herbicide', 'biopesticide', 'botanical', 'acaricide')),
    is_bio_or_botanical BOOLEAN NOT NULL DEFAULT FALSE,
    toxicity_class VARCHAR(60),
    ppe_requirements TEXT NOT NULL,
    environmental_precautions TEXT NOT NULL,
    pollinator_precautions TEXT NOT NULL,
    legal_restrictions TEXT NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    last_verified_date DATE NOT NULL,
    verification_status VARCHAR(40) NOT NULL DEFAULT 'verified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pesticide_products_active_ing ON pesticide_products(active_ingredient);

-- 10. pesticide_registrations (Approved crop-pest label mappings in India)
CREATE TABLE IF NOT EXISTS pesticide_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES pesticide_products(id) ON DELETE CASCADE,
    approved_crop VARCHAR(120) NOT NULL,
    approved_pest_or_disease VARCHAR(200) NOT NULL,
    label_dosage VARCHAR(200),
    dilution_and_application TEXT NOT NULL,
    pre_harvest_interval_days INTEGER,
    re_entry_interval_hours INTEGER,
    label_directions_summary TEXT NOT NULL,
    applicable_region VARCHAR(150) NOT NULL DEFAULT 'India (CIB&RC Approved)',
    source_name VARCHAR(255) NOT NULL,
    last_verified_date DATE NOT NULL,
    verification_status VARCHAR(40) NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('verified', 'needs_label_check', 'restricted')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pest_reg_crop_pest ON pesticide_registrations(approved_crop, approved_pest_or_disease);

-- 11. organic_alternatives
CREATE TABLE IF NOT EXISTS organic_alternatives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(180) NOT NULL,
    name_kn VARCHAR(200),
    management_category VARCHAR(40) NOT NULL CHECK (management_category IN ('pest_management', 'soil_management', 'disease_management')),
    input_classification VARCHAR(50) NOT NULL CHECK (input_classification IN ('traditional_practice', 'biological_input', 'npop_permitted_input')),
    description TEXT NOT NULL,
    suitable_crops TEXT NOT NULL,
    target_pest_or_purpose TEXT NOT NULL,
    application_guidance TEXT NOT NULL,
    benefits TEXT NOT NULL,
    limitations TEXT NOT NULL,
    precautions TEXT NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    applicable_region VARCHAR(150) NOT NULL DEFAULT 'India',
    last_verified_date DATE NOT NULL,
    verification_status VARCHAR(40) NOT NULL DEFAULT 'verified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_organic_alt_category ON organic_alternatives(management_category);

-- 12. disease_records
CREATE TABLE IF NOT EXISTS disease_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
    crop_type VARCHAR(120) NOT NULL,
    observed_symptoms TEXT,
    image_filename VARCHAR(255) NOT NULL,
    image_path VARCHAR(500) NOT NULL,
    possible_diagnosis VARCHAR(255) NOT NULL,
    confidence_level VARCHAR(50),
    analysis_payload JSONB NOT NULL,
    ai_model_used VARCHAR(80) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_disease_records_user_id ON disease_records(user_id);

-- 13. chatbot_conversations
CREATE TABLE IF NOT EXISTS chatbot_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL DEFAULT 'Agricultural Advisory Chat',
    language VARCHAR(10) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'kn')),
    context_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_conv_user_id ON chatbot_conversations(user_id);

-- 14. chatbot_messages
CREATE TABLE IF NOT EXISTS chatbot_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
    sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_msg_conv_id ON chatbot_messages(conversation_id);

-- 15. educational_articles
CREATE TABLE IF NOT EXISTS educational_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(200) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    language VARCHAR(10) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'kn')),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    publication_source VARCHAR(255) NOT NULL,
    publication_date DATE NOT NULL,
    applicable_region VARCHAR(150) NOT NULL DEFAULT 'India',
    verification_status VARCHAR(40) NOT NULL DEFAULT 'verified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_articles_category_lang ON educational_articles(category, language);

-- 16. admin_users
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    admin_level VARCHAR(40) NOT NULL DEFAULT 'admin' CHECK (admin_level IN ('admin', 'super_admin', 'agronomist_reviewer')),
    department VARCHAR(120) DEFAULT 'Agricultural Quality & Safety',
    permissions JSONB NOT NULL DEFAULT '["manage_crops","manage_pesticides","manage_articles","view_reports"]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Supporting Tables: notifications, support_inquiries, password_reset_tokens
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'advisory',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);

CREATE TABLE IF NOT EXISTS support_inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    mobile_number VARCHAR(20),
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security (Supabase PostgreSQL)
ALTER TABLE farmer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE farm_crops ENABLE ROW LEVEL SECURITY;
ALTER TABLE soil_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE advisory_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE disease_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Farmers access own profile" ON farmer_profiles FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own farms" ON farms FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own crops" ON farm_crops FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own soil reports" ON soil_reports FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own advisories" ON advisory_reports FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own disease records" ON disease_records FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own chats" ON chatbot_conversations FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Farmers access own notifications" ON notifications FOR ALL USING (auth.uid() = user_id);
