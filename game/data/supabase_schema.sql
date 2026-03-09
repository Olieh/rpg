-- Tabela para partidas online (multiplayer via link).
-- Execute no SQL Editor do seu projeto Supabase: https://app.supabase.com → seu projeto → SQL Editor.

CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Atualizar updated_at ao modificar a linha (opcional).
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS games_updated_at ON games;
CREATE TRIGGER games_updated_at
  BEFORE UPDATE ON games
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at();

-- Política para permitir leitura/escrita com anon key (ajuste se usar auth depois).
ALTER TABLE games ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon read and insert and update" ON games;
CREATE POLICY "Allow anon read and insert and update" ON games
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);
