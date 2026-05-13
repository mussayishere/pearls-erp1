-- =============================================================
--  PEARLS EDUCATION CITY — COMPLETE DATABASE SCHEMA  (v2)
--
--  HOW TO RUN
--  1. Open Supabase Dashboard → SQL Editor → New Query
--  2. Paste this entire file and click Run
--  3. Safe to re-run multiple times (fully idempotent)
--
--  AFTER RUNNING
--  4. Go to Authentication → Users → Add User
--     (create your director account with email + password)
--  5. In SQL Editor run:
--     SELECT public.promote_to_director('your@email.com');
-- =============================================================

-- ─────────────────────────────────────────────────────────────
-- HELPER FUNCTIONS
-- ─────────────────────────────────────────────────────────────

-- Auto-update updated_at on every UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Returns the calling user's role WITHOUT going through RLS.
-- Uses plpgsql so table references resolve at runtime (not parse time).
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public AS $$
BEGIN
  RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$$;

-- Check whether an email exists in profiles (used by the magic-link flow on the login page)
CREATE OR REPLACE FUNCTION public.check_email_exists(email text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.email = check_email_exists.email
  );
END;
$$;

-- Auto-create a profiles row whenever a new auth.users row is inserted
-- (covers OAuth sign-in, magic link, and API-created users)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Promote any existing user to director role (run once after creating the account)
CREATE OR REPLACE FUNCTION public.promote_to_director(user_email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  updated_count int;
BEGIN
  UPDATE public.profiles
  SET role        = 'director',
      designation = 'School Director',
      is_active   = true
  WHERE email = user_email;

  GET DIAGNOSTICS updated_count = ROW_COUNT;

  IF updated_count = 0 THEN
    RETURN 'No profile found for ' || user_email || '. Make sure the user has signed up first.';
  END IF;

  RETURN 'Done — ' || user_email || ' is now a director.';
END;
$$;


-- ─────────────────────────────────────────────────────────────
-- 1. INSTITUTIONS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.institutions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  slug        text        UNIQUE NOT NULL,
  short_name  text,
  logo_url    text,
  color       text,
  address     text,
  phone       text,
  email       text,
  description text,
  is_active   boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "institutions_select" ON public.institutions;
DROP POLICY IF EXISTS "institutions_all"    ON public.institutions;
-- legacy names from old runs
DROP POLICY IF EXISTS "Institutions are readable by all authenticated users" ON public.institutions;
DROP POLICY IF EXISTS "Only directors can manage institutions"               ON public.institutions;

CREATE POLICY "institutions_select"
  ON public.institutions FOR SELECT TO authenticated USING (true);

CREATE POLICY "institutions_all"
  ON public.institutions FOR ALL TO authenticated
  USING (public.get_my_role() = 'director');

-- Seed the 4 institutions
INSERT INTO public.institutions (name, slug, short_name, color, email) VALUES
  ('Allied School Bhowana',        'allied',     'Allied',     '#3BB4E5', 'allied@pearlseducation.com'),
  ('Pearls International College', 'college',    'College',    '#2E7D5B', 'college@pearlseducation.com'),
  ('Pearls Montessori',            'montessori', 'Montessori', '#E8743D', 'montessori@pearlseducation.com'),
  ('Pearls UniGlobal',             'uniglobal',  'UniGlobal',  '#B87333', 'uniglobal@pearlseducation.com')
ON CONFLICT (slug) DO NOTHING;


-- ─────────────────────────────────────────────────────────────
-- 2. PROFILES (extends auth.users)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id                  uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email               text        UNIQUE,
  full_name           text,
  role                text        NOT NULL DEFAULT 'student'
                                  CHECK (role IN ('director','admin','principal','teacher','student','parent')),
  primary_institution uuid        REFERENCES public.institutions(id) ON DELETE SET NULL,
  phone               text,
  address             text,
  gender              text        CHECK (gender IN ('male','female','other')),
  date_of_birth       date,
  avatar_url          text,
  employee_id         text        UNIQUE,
  student_id          text        UNIQUE,
  joining_date        date,
  qualification       text,
  designation         text,
  is_active           boolean     NOT NULL DEFAULT true,
  created_by          uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS profiles_role_idx        ON public.profiles(role);
CREATE INDEX IF NOT EXISTS profiles_institution_idx ON public.profiles(primary_institution);
CREATE INDEX IF NOT EXISTS profiles_name_fts
  ON public.profiles USING gin(
    to_tsvector('simple', coalesce(full_name,'') || ' ' || coalesce(email,''))
  );

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own"   ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_staff" ON public.profiles;
DROP POLICY IF EXISTS "profiles_all_mgmt"     ON public.profiles;
-- legacy names
DROP POLICY IF EXISTS "Users can view their own profile"               ON public.profiles;
DROP POLICY IF EXISTS "Directors and admins can view all profiles"     ON public.profiles;
DROP POLICY IF EXISTS "Directors and admins can manage profiles"       ON public.profiles;

CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_select_staff"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "profiles_all_mgmt"
  ON public.profiles FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin'));

-- Auth trigger: create profile row on new signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ─────────────────────────────────────────────────────────────
-- 3. CLASSES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.classes (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid        NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name           text        NOT NULL,
  display_order  int         NOT NULL DEFAULT 0,
  is_active      boolean     NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name)
);

CREATE INDEX IF NOT EXISTS classes_institution_idx ON public.classes(institution_id);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "classes_select" ON public.classes;
DROP POLICY IF EXISTS "classes_all"    ON public.classes;
DROP POLICY IF EXISTS "Authenticated users can view classes"  ON public.classes;
DROP POLICY IF EXISTS "Admin/Director can manage classes"     ON public.classes;

CREATE POLICY "classes_select"
  ON public.classes FOR SELECT TO authenticated USING (true);

CREATE POLICY "classes_all"
  ON public.classes FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));


-- ─────────────────────────────────────────────────────────────
-- 4. SECTIONS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sections (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id   uuid        NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  name       text        NOT NULL,
  capacity   int         NOT NULL DEFAULT 40,
  is_active  boolean     NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, name)
);

CREATE INDEX IF NOT EXISTS sections_class_idx ON public.sections(class_id);

ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sections_select" ON public.sections;
DROP POLICY IF EXISTS "sections_all"    ON public.sections;
DROP POLICY IF EXISTS "Authenticated users can view sections" ON public.sections;
DROP POLICY IF EXISTS "Admin/Director can manage sections"    ON public.sections;

CREATE POLICY "sections_select"
  ON public.sections FOR SELECT TO authenticated USING (true);

CREATE POLICY "sections_all"
  ON public.sections FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));


-- ─────────────────────────────────────────────────────────────
-- 5. SUBJECTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.subjects (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid        NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id       uuid        REFERENCES public.classes(id) ON DELETE CASCADE,
  name           text        NOT NULL,
  code           text,
  full_marks     int         NOT NULL DEFAULT 100,
  pass_marks     int         NOT NULL DEFAULT 40,
  is_active      boolean     NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subjects_institution_idx ON public.subjects(institution_id);
CREATE INDEX IF NOT EXISTS subjects_class_idx       ON public.subjects(class_id);

ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subjects_select" ON public.subjects;
DROP POLICY IF EXISTS "subjects_all"    ON public.subjects;
DROP POLICY IF EXISTS "Authenticated users can view subjects" ON public.subjects;
DROP POLICY IF EXISTS "Admin/Director can manage subjects"    ON public.subjects;

CREATE POLICY "subjects_select"
  ON public.subjects FOR SELECT TO authenticated USING (true);

CREATE POLICY "subjects_all"
  ON public.subjects FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));


-- ─────────────────────────────────────────────────────────────
-- 6. STUDENT ENROLLMENTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.student_enrollments (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id    uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id    uuid        NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  academic_year text        NOT NULL,
  roll_number   text,
  is_active     boolean     NOT NULL DEFAULT true,
  enrolled_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, section_id, academic_year)
);

CREATE INDEX IF NOT EXISTS enrollments_student_idx ON public.student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS enrollments_section_idx ON public.student_enrollments(section_id);
CREATE INDEX IF NOT EXISTS enrollments_year_idx    ON public.student_enrollments(academic_year);

ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "enrollments_all"            ON public.student_enrollments;
DROP POLICY IF EXISTS "enrollments_student_select" ON public.student_enrollments;
DROP POLICY IF EXISTS "enrollments_teacher_select" ON public.student_enrollments;
DROP POLICY IF EXISTS "Admin/Principal can manage enrollments"        ON public.student_enrollments;
DROP POLICY IF EXISTS "Students can view own enrollment"              ON public.student_enrollments;
DROP POLICY IF EXISTS "Teachers can view their section enrollments"   ON public.student_enrollments;

CREATE POLICY "enrollments_all"
  ON public.student_enrollments FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "enrollments_student_select"
  ON public.student_enrollments FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- NOTE: enrollments_teacher_select is created AFTER teacher_section_assignments
-- (below) because the policy body references that table.


-- ─────────────────────────────────────────────────────────────
-- 7. TEACHER SECTION ASSIGNMENTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.teacher_section_assignments (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id       uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id       uuid        NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  subject_id       uuid        REFERENCES public.subjects(id) ON DELETE SET NULL,
  academic_year    text        NOT NULL,
  is_class_teacher boolean     NOT NULL DEFAULT false,
  assigned_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, section_id, subject_id, academic_year)
);

CREATE INDEX IF NOT EXISTS tsa_teacher_idx ON public.teacher_section_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS tsa_section_idx ON public.teacher_section_assignments(section_id);

ALTER TABLE public.teacher_section_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tsa_all"            ON public.teacher_section_assignments;
DROP POLICY IF EXISTS "tsa_teacher_select" ON public.teacher_section_assignments;
DROP POLICY IF EXISTS "Admin/Principal can manage teacher assignments" ON public.teacher_section_assignments;
DROP POLICY IF EXISTS "Teachers can view own assignments"             ON public.teacher_section_assignments;

CREATE POLICY "tsa_all"
  ON public.teacher_section_assignments FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "tsa_teacher_select"
  ON public.teacher_section_assignments FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- Deferred policy: teacher can see enrollments for their assigned sections
DROP POLICY IF EXISTS "enrollments_teacher_select" ON public.student_enrollments;
CREATE POLICY "enrollments_teacher_select"
  ON public.student_enrollments FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.teacher_section_assignments tsa
    WHERE tsa.teacher_id = auth.uid()
      AND tsa.section_id = student_enrollments.section_id
  ));


-- ─────────────────────────────────────────────────────────────
-- 8. ATTENDANCE
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.attendance (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id uuid        NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  date       date        NOT NULL,
  status     text        NOT NULL DEFAULT 'present'
                         CHECK (status IN ('present','absent','late','leave','holiday')),
  remarks    text,
  marked_by  uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  marked_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, date)
);

CREATE INDEX IF NOT EXISTS attendance_student_idx      ON public.attendance(student_id);
CREATE INDEX IF NOT EXISTS attendance_section_idx      ON public.attendance(section_id);
CREATE INDEX IF NOT EXISTS attendance_date_idx         ON public.attendance(date DESC);
CREATE INDEX IF NOT EXISTS attendance_student_date_idx ON public.attendance(student_id, date DESC);
CREATE INDEX IF NOT EXISTS attendance_section_date_idx ON public.attendance(section_id, date DESC);

ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "attendance_staff_all"     ON public.attendance;
DROP POLICY IF EXISTS "attendance_student_select" ON public.attendance;
DROP POLICY IF EXISTS "Teachers/Admin can manage attendance" ON public.attendance;
DROP POLICY IF EXISTS "Students can view own attendance"     ON public.attendance;

CREATE POLICY "attendance_staff_all"
  ON public.attendance FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal','teacher'));

CREATE POLICY "attendance_student_select"
  ON public.attendance FOR SELECT TO authenticated
  USING (student_id = auth.uid());


-- ─────────────────────────────────────────────────────────────
-- 9. EXAMS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.exams (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid        NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id       uuid        REFERENCES public.classes(id) ON DELETE CASCADE,
  name           text        NOT NULL,
  exam_type      text        NOT NULL DEFAULT 'term'
                             CHECK (exam_type IN ('unit_test','midterm','final','annual','class_test','other')),
  academic_year  text        NOT NULL,
  start_date     date,
  end_date       date,
  total_marks    int         NOT NULL DEFAULT 100,
  is_published   boolean     NOT NULL DEFAULT false,
  created_by     uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS exams_institution_idx ON public.exams(institution_id);
CREATE INDEX IF NOT EXISTS exams_class_idx       ON public.exams(class_id);

ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exams_select"              ON public.exams;
DROP POLICY IF EXISTS "exams_staff_all"           ON public.exams;
DROP POLICY IF EXISTS "Authenticated users can view published exams" ON public.exams;
DROP POLICY IF EXISTS "Admin/Principal can manage exams"             ON public.exams;

CREATE POLICY "exams_select"
  ON public.exams FOR SELECT TO authenticated
  USING (is_published = true OR public.get_my_role() IN ('director','admin','principal','teacher'));

CREATE POLICY "exams_staff_all"
  ON public.exams FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));


-- ─────────────────────────────────────────────────────────────
-- 10. RESULTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.results (
  id         uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id    uuid         NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id uuid         NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id uuid         NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  marks      numeric(6,2) NOT NULL DEFAULT 0,
  grade      text,
  remarks    text,
  entered_by uuid         REFERENCES public.profiles(id) ON DELETE SET NULL,
  entered_at timestamptz  NOT NULL DEFAULT now(),
  updated_at timestamptz  NOT NULL DEFAULT now(),
  UNIQUE (exam_id, student_id, subject_id)
);

CREATE INDEX IF NOT EXISTS results_exam_idx     ON public.results(exam_id);
CREATE INDEX IF NOT EXISTS results_student_idx  ON public.results(student_id);
CREATE INDEX IF NOT EXISTS results_subject_idx  ON public.results(subject_id);
CREATE INDEX IF NOT EXISTS results_exam_student_idx ON public.results(exam_id, student_id);

DROP TRIGGER IF EXISTS results_set_updated_at ON public.results;
CREATE TRIGGER results_set_updated_at
  BEFORE UPDATE ON public.results
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "results_staff_all"      ON public.results;
DROP POLICY IF EXISTS "results_student_select" ON public.results;
DROP POLICY IF EXISTS "Teachers/Admin can manage results" ON public.results;
DROP POLICY IF EXISTS "Students can view own results"     ON public.results;

CREATE POLICY "results_staff_all"
  ON public.results FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal','teacher'));

CREATE POLICY "results_student_select"
  ON public.results FOR SELECT TO authenticated
  USING (student_id = auth.uid());


-- ─────────────────────────────────────────────────────────────
-- 11. TIMETABLE SLOTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.timetable_slots (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id    uuid        NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  subject_id    uuid        REFERENCES public.subjects(id) ON DELETE SET NULL,
  teacher_id    uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  day_of_week   int         NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  period        int         NOT NULL,
  start_time    time        NOT NULL,
  end_time      time        NOT NULL,
  room          text,
  academic_year text        NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (section_id, day_of_week, period, academic_year)
);

CREATE INDEX IF NOT EXISTS timetable_section_idx ON public.timetable_slots(section_id);
CREATE INDEX IF NOT EXISTS timetable_teacher_idx ON public.timetable_slots(teacher_id);

ALTER TABLE public.timetable_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "timetable_select"  ON public.timetable_slots;
DROP POLICY IF EXISTS "timetable_all"     ON public.timetable_slots;
DROP POLICY IF EXISTS "Authenticated users can view timetable"   ON public.timetable_slots;
DROP POLICY IF EXISTS "Admin/Principal can manage timetable"     ON public.timetable_slots;

CREATE POLICY "timetable_select"
  ON public.timetable_slots FOR SELECT TO authenticated USING (true);

CREATE POLICY "timetable_all"
  ON public.timetable_slots FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));


-- ─────────────────────────────────────────────────────────────
-- 12. FEE STRUCTURES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.fee_structures (
  id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid         NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id       uuid         REFERENCES public.classes(id) ON DELETE CASCADE,
  name           text         NOT NULL,
  fee_type       text         NOT NULL DEFAULT 'monthly'
                              CHECK (fee_type IN ('admission','monthly','annual','exam','transport','other')),
  amount         numeric(12,2) NOT NULL CHECK (amount >= 0),
  academic_year  text         NOT NULL,
  description    text,
  is_active      boolean      NOT NULL DEFAULT true,
  created_at     timestamptz  NOT NULL DEFAULT now(),
  updated_at     timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS fee_structures_institution_idx ON public.fee_structures(institution_id);
CREATE INDEX IF NOT EXISTS fee_structures_class_idx       ON public.fee_structures(class_id);

DROP TRIGGER IF EXISTS fee_structures_set_updated_at ON public.fee_structures;
CREATE TRIGGER fee_structures_set_updated_at
  BEFORE UPDATE ON public.fee_structures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fee_structures_select" ON public.fee_structures;
DROP POLICY IF EXISTS "fee_structures_all"    ON public.fee_structures;
DROP POLICY IF EXISTS "Admin/Director can view fee structures"  ON public.fee_structures;
DROP POLICY IF EXISTS "Director can manage fee structures"      ON public.fee_structures;

CREATE POLICY "fee_structures_select"
  ON public.fee_structures FOR SELECT TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "fee_structures_all"
  ON public.fee_structures FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin'));


-- ─────────────────────────────────────────────────────────────
-- 13. FEES  (student challan per month)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.fees (
  id               uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id       uuid         NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution_id   uuid         REFERENCES public.institutions(id) ON DELETE SET NULL,
  fee_structure_id uuid         REFERENCES public.fee_structures(id) ON DELETE SET NULL,
  month            text         NOT NULL,
  description      text,
  amount_due       numeric(12,2) NOT NULL DEFAULT 0 CHECK (amount_due >= 0),
  amount_paid      numeric(12,2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  status           text         NOT NULL DEFAULT 'unpaid'
                                CHECK (status IN ('unpaid','partial','paid','overdue','waived')),
  due_date         date,
  paid_at          timestamptz,
  challan_number   text         UNIQUE,
  late_fee         numeric(12,2) NOT NULL DEFAULT 0,
  discount         numeric(12,2) NOT NULL DEFAULT 0,
  created_at       timestamptz  NOT NULL DEFAULT now(),
  updated_at       timestamptz  NOT NULL DEFAULT now(),
  UNIQUE (student_id, month, description)
);

CREATE INDEX IF NOT EXISTS fees_student_idx          ON public.fees(student_id);
CREATE INDEX IF NOT EXISTS fees_institution_idx      ON public.fees(institution_id);
CREATE INDEX IF NOT EXISTS fees_month_idx            ON public.fees(month);
CREATE INDEX IF NOT EXISTS fees_status_idx           ON public.fees(status);
CREATE INDEX IF NOT EXISTS fees_due_date_idx         ON public.fees(due_date);
CREATE INDEX IF NOT EXISTS fees_student_status_idx   ON public.fees(student_id, status);
CREATE INDEX IF NOT EXISTS fees_institution_month_idx ON public.fees(institution_id, month);

DROP TRIGGER IF EXISTS fees_set_updated_at ON public.fees;
CREATE TRIGGER fees_set_updated_at
  BEFORE UPDATE ON public.fees
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.fees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fees_staff_all"      ON public.fees;
DROP POLICY IF EXISTS "fees_student_select" ON public.fees;
DROP POLICY IF EXISTS "Admins can manage fees"       ON public.fees;
DROP POLICY IF EXISTS "Students can view own fees"   ON public.fees;

CREATE POLICY "fees_staff_all"
  ON public.fees FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "fees_student_select"
  ON public.fees FOR SELECT TO authenticated
  USING (student_id = auth.uid());


-- ─────────────────────────────────────────────────────────────
-- 14. FEE PAYMENTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.fee_payments (
  id               uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id           uuid         REFERENCES public.fees(id) ON DELETE SET NULL,
  student_id       uuid         NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount           numeric(12,2) NOT NULL CHECK (amount > 0),
  method           text         NOT NULL DEFAULT 'cash'
                                CHECK (method IN ('cash','bank','easypaisa','jazzcash','online','cheque')),
  receipt_number   text         UNIQUE NOT NULL,
  reference_number text,
  receipt_date     timestamptz  NOT NULL DEFAULT now(),
  received_by      uuid         REFERENCES public.profiles(id) ON DELETE SET NULL,
  received_by_email text,
  notes            text,
  created_at       timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS fee_payments_student_idx      ON public.fee_payments(student_id);
CREATE INDEX IF NOT EXISTS fee_payments_fee_idx          ON public.fee_payments(fee_id);
CREATE INDEX IF NOT EXISTS fee_payments_receipt_date_idx ON public.fee_payments(receipt_date DESC);

ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fee_payments_staff_all"      ON public.fee_payments;
DROP POLICY IF EXISTS "fee_payments_student_select" ON public.fee_payments;
DROP POLICY IF EXISTS "Admins can manage fee_payments"      ON public.fee_payments;
DROP POLICY IF EXISTS "Students can view own fee_payments"  ON public.fee_payments;

CREATE POLICY "fee_payments_staff_all"
  ON public.fee_payments FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "fee_payments_student_select"
  ON public.fee_payments FOR SELECT TO authenticated
  USING (student_id = auth.uid());


-- ─────────────────────────────────────────────────────────────
-- 15. FINANCE ENTRIES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.finance_entries (
  id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid         REFERENCES public.institutions(id) ON DELETE SET NULL,
  type           text         NOT NULL CHECK (type IN ('income','expense')),
  category       text         NOT NULL,
  amount         numeric(14,2) NOT NULL CHECK (amount > 0),
  description    text,
  reference      text,
  entry_date     date         NOT NULL DEFAULT CURRENT_DATE,
  entered_by     uuid         REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz  NOT NULL DEFAULT now(),
  updated_at     timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS finance_institution_idx ON public.finance_entries(institution_id);
CREATE INDEX IF NOT EXISTS finance_date_idx        ON public.finance_entries(entry_date DESC);
CREATE INDEX IF NOT EXISTS finance_type_idx        ON public.finance_entries(type);

DROP TRIGGER IF EXISTS finance_set_updated_at ON public.finance_entries;
CREATE TRIGGER finance_set_updated_at
  BEFORE UPDATE ON public.finance_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.finance_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "finance_all"               ON public.finance_entries;
DROP POLICY IF EXISTS "finance_principal_select"  ON public.finance_entries;
DROP POLICY IF EXISTS "Director/Admin can manage finance"              ON public.finance_entries;
DROP POLICY IF EXISTS "Principal can view own institution finance"     ON public.finance_entries;

CREATE POLICY "finance_all"
  ON public.finance_entries FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin'));

CREATE POLICY "finance_principal_select"
  ON public.finance_entries FOR SELECT TO authenticated
  USING (
    public.get_my_role() = 'principal'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.primary_institution = finance_entries.institution_id
    )
  );


-- ─────────────────────────────────────────────────────────────
-- 16. APPLICATIONS (admissions)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.applications (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id  uuid        NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  form_data       jsonb       NOT NULL DEFAULT '{}',
  applicant_name  text        NOT NULL,
  applicant_email text,
  applicant_phone text,
  applying_for    text,
  academic_year   text,
  status          text        NOT NULL DEFAULT 'new'
                              CHECK (status IN ('new','reviewing','shortlisted','accepted','rejected','enrolled','withdrawn')),
  reviewed_by     uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at     timestamptz,
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS applications_institution_idx ON public.applications(institution_id);
CREATE INDEX IF NOT EXISTS applications_status_idx      ON public.applications(status);
CREATE INDEX IF NOT EXISTS applications_date_idx        ON public.applications(created_at DESC);

DROP TRIGGER IF EXISTS applications_set_updated_at ON public.applications;
CREATE TRIGGER applications_set_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "applications_staff_all"   ON public.applications;
DROP POLICY IF EXISTS "applications_public_insert" ON public.applications;
DROP POLICY IF EXISTS "Admin/Principal can manage applications"   ON public.applications;
DROP POLICY IF EXISTS "Anyone can insert applications (public form)" ON public.applications;

CREATE POLICY "applications_staff_all"
  ON public.applications FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal'));

CREATE POLICY "applications_public_insert"
  ON public.applications FOR INSERT TO anon, authenticated
  WITH CHECK (true);


-- ─────────────────────────────────────────────────────────────
-- 17. ANNOUNCEMENTS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.announcements (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid        REFERENCES public.institutions(id) ON DELETE CASCADE,
  title          text        NOT NULL,
  body           text        NOT NULL,
  category       text        NOT NULL DEFAULT 'general'
                             CHECK (category IN ('general','academic','event','holiday','exam','urgent','fee')),
  target_roles   text[]      NOT NULL DEFAULT ARRAY['student','teacher','principal'],
  is_pinned      boolean     NOT NULL DEFAULT false,
  published_at   timestamptz,
  expires_at     timestamptz,
  created_by     uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS announcements_institution_idx ON public.announcements(institution_id);
CREATE INDEX IF NOT EXISTS announcements_date_idx        ON public.announcements(created_at DESC);

DROP TRIGGER IF EXISTS announcements_set_updated_at ON public.announcements;
CREATE TRIGGER announcements_set_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "announcements_select" ON public.announcements;
DROP POLICY IF EXISTS "announcements_all"    ON public.announcements;
DROP POLICY IF EXISTS "Authenticated users can view announcements for their institution" ON public.announcements;
DROP POLICY IF EXISTS "Admin/Principal can manage announcements"                         ON public.announcements;

CREATE POLICY "announcements_select"
  ON public.announcements FOR SELECT TO authenticated USING (true);

CREATE POLICY "announcements_all"
  ON public.announcements FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin','principal','teacher'));


-- ─────────────────────────────────────────────────────────────
-- 18. NOTES (class materials)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.notes (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id   uuid        REFERENCES public.sections(id) ON DELETE CASCADE,
  subject_id   uuid        REFERENCES public.subjects(id) ON DELETE SET NULL,
  teacher_id   uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title        text        NOT NULL,
  body         text,
  file_url     text,
  file_name    text,
  file_type    text,
  is_published boolean     NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notes_section_idx ON public.notes(section_id);
CREATE INDEX IF NOT EXISTS notes_teacher_idx ON public.notes(teacher_id);
CREATE INDEX IF NOT EXISTS notes_date_idx    ON public.notes(created_at DESC);

DROP TRIGGER IF EXISTS notes_set_updated_at ON public.notes;
CREATE TRIGGER notes_set_updated_at
  BEFORE UPDATE ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notes_staff_all"      ON public.notes;
DROP POLICY IF EXISTS "notes_student_select" ON public.notes;
DROP POLICY IF EXISTS "Teachers can manage own notes"                       ON public.notes;
DROP POLICY IF EXISTS "Students can view published notes for their section" ON public.notes;

CREATE POLICY "notes_staff_all"
  ON public.notes FOR ALL TO authenticated
  USING (
    teacher_id = auth.uid()
    OR public.get_my_role() IN ('director','admin','principal')
  );

CREATE POLICY "notes_student_select"
  ON public.notes FOR SELECT TO authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.student_enrollments
      WHERE student_id = auth.uid()
        AND section_id = notes.section_id
    )
  );


-- ─────────────────────────────────────────────────────────────
-- 19. AUDIT LOGS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_email text,
  action     text        NOT NULL,
  table_name text,
  record_id  uuid,
  old_data   jsonb,
  new_data   jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_user_idx   ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS audit_date_idx   ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_action_idx ON public.audit_logs(action);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_director_select" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_insert"          ON public.audit_logs;
DROP POLICY IF EXISTS "Only directors can view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "System can insert audit logs"       ON public.audit_logs;

CREATE POLICY "audit_director_select"
  ON public.audit_logs FOR SELECT TO authenticated
  USING (public.get_my_role() = 'director');

CREATE POLICY "audit_insert"
  ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);


-- ─────────────────────────────────────────────────────────────
-- 20. VISA APPLICATIONS (UniGlobal)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.visa_applications (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_name  text        NOT NULL,
  applicant_email text        NOT NULL,
  applicant_phone text,
  passport_number text,
  destination     text        NOT NULL,
  visa_type       text        NOT NULL
                              CHECK (visa_type IN ('student','work','visit','immigration','pr','other')),
  university      text,
  program         text,
  intake          text,
  status          text        NOT NULL DEFAULT 'inquiry'
                              CHECK (status IN ('inquiry','documents_pending','processing','submitted','approved','rejected','withdrawn')),
  form_data       jsonb       NOT NULL DEFAULT '{}',
  assigned_to     uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_by     uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS visa_status_idx ON public.visa_applications(status);
CREATE INDEX IF NOT EXISTS visa_date_idx   ON public.visa_applications(created_at DESC);

DROP TRIGGER IF EXISTS visa_set_updated_at ON public.visa_applications;
CREATE TRIGGER visa_set_updated_at
  BEFORE UPDATE ON public.visa_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.visa_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "visa_public_insert" ON public.visa_applications;
DROP POLICY IF EXISTS "visa_staff_all"     ON public.visa_applications;
DROP POLICY IF EXISTS "Anyone can submit visa inquiry"              ON public.visa_applications;
DROP POLICY IF EXISTS "UniGlobal admin can manage visa applications" ON public.visa_applications;

CREATE POLICY "visa_public_insert"
  ON public.visa_applications FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "visa_staff_all"
  ON public.visa_applications FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin'));


-- ─────────────────────────────────────────────────────────────
-- 21. CONSULTATIONS (UniGlobal bookings)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.consultations (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text        NOT NULL,
  email          text        NOT NULL,
  phone          text,
  preferred_date date,
  preferred_time text,
  service_type   text        NOT NULL
                             CHECK (service_type IN ('visa_guidance','university_selection','ielts_prep','document_help','general')),
  message        text,
  status         text        NOT NULL DEFAULT 'pending'
                             CHECK (status IN ('pending','confirmed','completed','cancelled')),
  assigned_to    uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "consultations_public_insert" ON public.consultations;
DROP POLICY IF EXISTS "consultations_staff_all"     ON public.consultations;
DROP POLICY IF EXISTS "Anyone can book consultation"    ON public.consultations;
DROP POLICY IF EXISTS "Admin can manage consultations"  ON public.consultations;

CREATE POLICY "consultations_public_insert"
  ON public.consultations FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "consultations_staff_all"
  ON public.consultations FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin'));


-- ─────────────────────────────────────────────────────────────
-- 22. VIEWS
-- ─────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW public.v_students AS
SELECT
  p.id,
  p.full_name,
  p.email,
  p.phone,
  p.gender,
  p.date_of_birth,
  p.student_id      AS student_number,
  p.avatar_url,
  p.is_active,
  p.created_at,
  p.primary_institution,
  i.name            AS institution_name,
  i.slug            AS institution_slug,
  se.section_id,
  s.name            AS section_name,
  c.id              AS class_id,
  c.name            AS class_name,
  se.academic_year,
  se.roll_number
FROM public.profiles p
LEFT JOIN public.institutions         i  ON i.id = p.primary_institution
LEFT JOIN public.student_enrollments  se ON se.student_id = p.id AND se.is_active = true
LEFT JOIN public.sections             s  ON s.id = se.section_id
LEFT JOIN public.classes              c  ON c.id = s.class_id
WHERE p.role = 'student';

CREATE OR REPLACE VIEW public.v_attendance_summary AS
SELECT
  a.student_id,
  p.full_name,
  p.primary_institution,
  date_trunc('month', a.date)                              AS month,
  COUNT(*) FILTER (WHERE a.status = 'present')             AS present_days,
  COUNT(*) FILTER (WHERE a.status = 'absent')              AS absent_days,
  COUNT(*) FILTER (WHERE a.status = 'late')                AS late_days,
  COUNT(*) FILTER (WHERE a.status = 'leave')               AS leave_days,
  COUNT(*)                                                 AS total_days
FROM public.attendance a
JOIN public.profiles p ON p.id = a.student_id
GROUP BY a.student_id, p.full_name, p.primary_institution, date_trunc('month', a.date);


-- ─────────────────────────────────────────────────────────────
-- 22b. PROFILE INSTITUTIONS (staff ↔ multiple institutions)
-- ─────────────────────────────────────────────────────────────
-- Allows a teacher or principal to be associated with
-- more than one institution. primary_institution on profiles
-- remains as the "home" / default institution.
CREATE TABLE IF NOT EXISTS public.profile_institutions (
  profile_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, institution_id)
);

CREATE INDEX IF NOT EXISTS pi_profile_idx     ON public.profile_institutions(profile_id);
CREATE INDEX IF NOT EXISTS pi_institution_idx ON public.profile_institutions(institution_id);

ALTER TABLE public.profile_institutions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pi_admin_all"   ON public.profile_institutions;
DROP POLICY IF EXISTS "pi_self_select" ON public.profile_institutions;

CREATE POLICY "pi_admin_all"
  ON public.profile_institutions FOR ALL TO authenticated
  USING (public.get_my_role() IN ('director','admin'));

CREATE POLICY "pi_self_select"
  ON public.profile_institutions FOR SELECT TO authenticated
  USING (profile_id = auth.uid());


-- ─────────────────────────────────────────────────────────────
-- END OF SCHEMA
-- ─────────────────────────────────────────────────────────────
-- QUICK-START CHECKLIST
--   1. Run this file in Supabase SQL Editor
--   2. Go to Authentication → Users → Create a new user
--      (your director email + password)
--   3. Run: SELECT public.promote_to_director('your@email.com');
--   4. Login at /login with those credentials
--   5. Visit /db-test to confirm everything is connected
-- =============================================================
