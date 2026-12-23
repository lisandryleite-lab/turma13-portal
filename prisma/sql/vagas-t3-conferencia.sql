-- Só confere: aparece como FALHOU no log do build se o total de vagas não for 184.
DO $$
DECLARE total integer;
BEGIN
  SELECT coalesce(sum("vagasPrevistas"), 0) INTO total FROM "OPM";
  IF total <> 184 THEN RAISE EXCEPTION 'vagas T3: total = %, esperado 184', total; END IF;
END $$;
