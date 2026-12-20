-- Christmas limited UR skin support. Event ends at midnight JST on 2027-01-01.
ALTER TABLE public.player_wallets DROP CONSTRAINT IF EXISTS player_wallets_equipped_skin_check;
ALTER TABLE public.player_wallets ADD CONSTRAINT player_wallets_equipped_skin_check
  CHECK (equipped_skin IN ('default','mint','sky','aurora','santa'));

ALTER TABLE public.player_items DROP CONSTRAINT IF EXISTS player_items_item_id_check;
ALTER TABLE public.player_items ADD CONSTRAINT player_items_item_id_check
  CHECK (item_id IN ('mint','sky','wing','aurora','santa'));

CREATE OR REPLACE FUNCTION public.draw_player_gacha(p_request uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  u uuid := auth.uid();
  w public.player_wallets;
  a public.player_actions;
  roll double precision;
  prize text;
  event_active boolean := clock_timestamp() < timestamptz '2027-01-01 00:00:00 Asia/Tokyo';
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO w FROM public.player_wallets WHERE user_id=u FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Claim login bonus first'; END IF;
  SELECT * INTO a FROM public.player_actions WHERE user_id=u AND request_id=p_request;
  IF FOUND THEN
    IF a.kind<>'gacha' THEN RAISE EXCEPTION 'Invalid request'; END IF;
    RETURN a.item_id;
  END IF;
  IF w.coins<1 THEN RAISE EXCEPTION 'Not enough coins'; END IF;
  roll := random();
  IF event_active THEN
    prize := CASE
      WHEN roll < 0.55 THEN 'mint'
      WHEN roll < 0.845 THEN 'sky'
      WHEN roll < 0.965 THEN 'wing'
      WHEN roll < 0.995 THEN 'aurora'
      ELSE 'santa'
    END;
  ELSE
    prize := CASE
      WHEN roll < 0.55 THEN 'mint'
      WHEN roll < 0.85 THEN 'sky'
      WHEN roll < 0.97 THEN 'wing'
      ELSE 'aurora'
    END;
  END IF;
  UPDATE public.player_wallets SET coins=coins-1 WHERE user_id=u;
  INSERT INTO public.player_items(user_id,item_id,quantity) VALUES(u,prize,1)
    ON CONFLICT(user_id,item_id) DO UPDATE SET quantity=player_items.quantity+1;
  INSERT INTO public.player_actions(user_id,request_id,kind,item_id) VALUES(u,p_request,'gacha',prize);
  RETURN prize;
END; $$;

CREATE OR REPLACE FUNCTION public.equip_player_skin(p_skin text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid();
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_skin NOT IN ('default','mint','sky','aurora','santa') THEN RAISE EXCEPTION 'Invalid skin'; END IF;
  IF p_skin<>'default' AND NOT EXISTS(
    SELECT 1 FROM public.player_items WHERE user_id=u AND item_id=p_skin AND quantity>0
  ) THEN RAISE EXCEPTION 'Skin not owned'; END IF;
  UPDATE public.player_wallets SET equipped_skin=p_skin WHERE user_id=u;
END; $$;
