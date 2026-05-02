-- ============================================================
--  FEES MODULE — Drop if exists, then create
--  Run this in Supabase SQL Editor (or psql)
--  Order matters: fee_payments depends on fees, fees depends
--  on profiles and institutions.
-- ============================================================


-- ────────────────────────────────────────────────────────────
--  1. fee_payments  (child — drop first)
-- ────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS public.fee_payments CASCADE;

CREATE TABLE public.fee_payments (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    fee_id           uuid
                         REFERENCES public.fees(id)
                         ON DELETE SET NULL,

    student_id       uuid NOT NULL
                         REFERENCES public.profiles(id)
                         ON DELETE CASCADE,

    amount           numeric(12, 2) NOT NULL CHECK (amount > 0),
    method           text NOT NULL
                         DEFAULT 'cash'
                         CHECK (method IN ('cash','bank','easypaisa','jazzcash','online','cheque')),

    receipt_number   text UNIQUE NOT NULL,
    reference_number text,

    receipt_date     timestamptz NOT NULL DEFAULT now(),
    received_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    received_by_email text,

    created_at       timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common lookups
CREATE INDEX ON public.fee_payments (student_id);
CREATE INDEX ON public.fee_payments (fee_id);
CREATE INDEX ON public.fee_payments (receipt_date DESC);

-- Row-Level Security
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage fee_payments"
    ON public.fee_payments
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
              AND role IN ('admin', 'director', 'principal')
        )
    );

CREATE POLICY "Students can view own fee_payments"
    ON public.fee_payments
    FOR SELECT
    TO authenticated
    USING (student_id = auth.uid());


-- ────────────────────────────────────────────────────────────
--  2. fees  (parent — drop after child is gone)
-- ────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS public.fees CASCADE;

CREATE TABLE public.fees (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    student_id     uuid NOT NULL
                       REFERENCES public.profiles(id)
                       ON DELETE CASCADE,

    institution_id uuid
                       REFERENCES public.institutions(id)
                       ON DELETE SET NULL,

    month          text NOT NULL,          -- e.g. '2025-04'
    description    text,                   -- e.g. 'Monthly Fee'

    amount_due     numeric(12, 2) NOT NULL DEFAULT 0 CHECK (amount_due >= 0),
    amount_paid    numeric(12, 2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),

    status         text NOT NULL
                       DEFAULT 'unpaid'
                       CHECK (status IN ('unpaid','partial','paid','overdue')),

    due_date       date,
    paid_at        timestamptz,

    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),

    UNIQUE (student_id, month)             -- one challan per student per month
);

-- Indexes
CREATE INDEX ON public.fees (student_id);
CREATE INDEX ON public.fees (institution_id);
CREATE INDEX ON public.fees (month);
CREATE INDEX ON public.fees (status);
CREATE INDEX ON public.fees (due_date);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fees_set_updated_at ON public.fees;
CREATE TRIGGER fees_set_updated_at
    BEFORE UPDATE ON public.fees
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row-Level Security
ALTER TABLE public.fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage fees"
    ON public.fees
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
              AND role IN ('admin', 'director', 'principal')
        )
    );

CREATE POLICY "Students can view own fees"
    ON public.fees
    FOR SELECT
    TO authenticated
    USING (student_id = auth.uid());


-- ────────────────────────────────────────────────────────────
--  Re-create fee_payments now that fees exists again
--  (CASCADE above already dropped it; recreate below)
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.fee_payments (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    fee_id           uuid
                         REFERENCES public.fees(id)
                         ON DELETE SET NULL,

    student_id       uuid NOT NULL
                         REFERENCES public.profiles(id)
                         ON DELETE CASCADE,

    amount           numeric(12, 2) NOT NULL CHECK (amount > 0),
    method           text NOT NULL
                         DEFAULT 'cash'
                         CHECK (method IN ('cash','bank','easypaisa','jazzcash','online','cheque')),

    receipt_number   text UNIQUE NOT NULL,
    reference_number text,

    receipt_date     timestamptz NOT NULL DEFAULT now(),
    received_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    received_by_email text,

    created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ON public.fee_payments (student_id);
CREATE INDEX ON public.fee_payments (fee_id);
CREATE INDEX ON public.fee_payments (receipt_date DESC);

ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage fee_payments"
    ON public.fee_payments
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
              AND role IN ('admin', 'director', 'principal')
        )
    );

CREATE POLICY "Students can view own fee_payments"
    ON public.fee_payments
    FOR SELECT
    TO authenticated
    USING (student_id = auth.uid());
