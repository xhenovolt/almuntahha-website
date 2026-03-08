-- ============================================================================
-- AL-MUNTAHHA PHASE 1 LMS: MISSING TABLES & ENHANCEMENTS
-- ============================================================================

-- Books Library Management
CREATE TABLE IF NOT EXISTS books (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    author_name VARCHAR(255),
    isbn VARCHAR(20),
    pdf_url VARCHAR(2048),
    cover_image_url VARCHAR(2048),
    category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
    uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    is_published BOOLEAN DEFAULT TRUE,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_books_category_id ON books(category_id);
CREATE INDEX idx_books_uploaded_by ON books(uploaded_by);
CREATE INDEX idx_books_is_published ON books(is_published);
CREATE INDEX idx_books_created_at ON books(created_at);

-- Book downloads tracking
CREATE TABLE IF NOT EXISTS book_downloads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    downloaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_book_download UNIQUE (book_id, user_id, downloaded_at)
);

CREATE INDEX idx_book_downloads_book_id ON book_downloads(book_id);
CREATE INDEX idx_book_downloads_user_id ON book_downloads(user_id);

-- Assignments (explicit assignments table separate from assessments)
CREATE TABLE IF NOT EXISTS assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT NOT NULL,
    description_ar TEXT,
    instructions_en TEXT,
    instructions_ar TEXT,
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    max_score INTEGER NOT NULL DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT check_max_score CHECK (max_score > 0 AND max_score <= 1000)
);

CREATE INDEX idx_assignments_course_id ON assignments(course_id);
CREATE INDEX idx_assignments_lesson_id ON assignments(lesson_id);
CREATE INDEX idx_assignments_due_date ON assignments(due_date);
CREATE INDEX idx_assignments_created_by ON assignments(created_by);
CREATE INDEX idx_assignments_is_active ON assignments(is_active);

-- Submissions (student submissions for assignments)
CREATE TABLE IF NOT EXISTS submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    submission_text TEXT,
    file_url VARCHAR(2048),
    file_name VARCHAR(255),
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    score INTEGER,
    feedback_en TEXT,
    feedback_ar TEXT,
    graded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    graded_at TIMESTAMP WITH TIME ZONE,
    is_late BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_submission UNIQUE (assignment_id, learner_id, submitted_at),
    CONSTRAINT check_score CHECK (score IS NULL OR (score >= 0 AND score <= 1000))
);

CREATE INDEX idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX idx_submissions_learner_id ON submissions(learner_id);
CREATE INDEX idx_submissions_graded_by ON submissions(graded_by);
CREATE INDEX idx_submissions_submitted_at ON submissions(submitted_at);
CREATE INDEX idx_submissions_graded_at ON submissions(graded_at);
CREATE INDEX idx_submissions_is_late ON submissions(is_late);

-- Course Progress Summary (per learner per course)
CREATE TABLE IF NOT EXISTS course_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    total_lessons INTEGER NOT NULL DEFAULT 0,
    completed_lessons INTEGER DEFAULT 0,
    current_lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    overall_progress_percentage INTEGER DEFAULT 0,
    time_spent_minutes INTEGER DEFAULT 0,
    average_score DECIMAL(5, 2),
    completion_date TIMESTAMP WITH TIME ZONE,
    last_accessed TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_course_progress UNIQUE (learner_id, course_id),
    CONSTRAINT check_progress CHECK (overall_progress_percentage >= 0 AND overall_progress_percentage <= 100)
);

CREATE INDEX idx_course_progress_learner_id ON course_progress(learner_id);
CREATE INDEX idx_course_progress_course_id ON course_progress(course_id);
CREATE INDEX idx_course_progress_overall_progress_percentage ON course_progress(overall_progress_percentage);
CREATE INDEX idx_course_progress_completion_date ON course_progress(completion_date);

-- Learner Performance Summary (for KPI dashboards)
CREATE TABLE IF NOT EXISTS learner_performance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_courses_enrolled INTEGER DEFAULT 0,
    completed_courses INTEGER DEFAULT 0,
    in_progress_courses INTEGER DEFAULT 0,
    average_course_score DECIMAL(5, 2),
    total_study_hours DECIMAL(10, 2) DEFAULT 0,
    total_assignments INTEGER DEFAULT 0,
    completed_assignments INTEGER DEFAULT 0,
    average_assignment_score DECIMAL(5, 2),
    last_activity TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_learner_performance UNIQUE (learner_id)
);

CREATE INDEX idx_learner_performance_learner_id ON learner_performance(learner_id);
CREATE INDEX idx_learner_performance_average_course_score ON learner_performance(average_course_score);
CREATE INDEX idx_learner_performance_last_activity ON learner_performance(last_activity);

-- Teacher Performance Summary (for analytics)
CREATE TABLE IF NOT EXISTS teacher_performance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_courses INTEGER DEFAULT 0,
    total_students INTEGER DEFAULT 0,
    total_assignments_assigned INTEGER DEFAULT 0,
    total_assignments_graded INTEGER DEFAULT 0,
    average_student_score DECIMAL(5, 2),
    average_course_completion_rate DECIMAL(5, 2),
    total_grading_hours DECIMAL(10, 2) DEFAULT 0,
    last_activity TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_teacher_performance UNIQUE (teacher_id)
);

CREATE INDEX idx_teacher_performance_teacher_id ON teacher_performance(teacher_id);
CREATE INDEX idx_teacher_performance_average_student_score ON teacher_performance(average_student_score);
CREATE INDEX idx_teacher_performance_last_activity ON teacher_performance(last_activity);

-- Add update triggers for new tables
CREATE TRIGGER update_books_updated_at BEFORE UPDATE ON books
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_course_progress_updated_at BEFORE UPDATE ON course_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_learner_performance_updated_at BEFORE UPDATE ON learner_performance
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teacher_performance_updated_at BEFORE UPDATE ON teacher_performance
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
