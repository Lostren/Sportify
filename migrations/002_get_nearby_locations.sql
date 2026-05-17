-- ============================================================
-- Função RPC para busca de locais próximos (PostGIS)
-- Step 6: Proximity Search
-- ============================================================

CREATE OR REPLACE FUNCTION get_nearby_locations(
  p_sport_key TEXT,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_radius_meters INTEGER DEFAULT 5000
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  address TEXT,
  phone TEXT,
  website TEXT,
  opening_hours TEXT,
  distance_meters DOUBLE PRECISION,
  city_name TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sl.id,
    sl.name,
    ST_Y(sl.location::geometry) AS latitude,
    ST_X(sl.location::geometry) AS longitude,
    sl.address,
    sl.phone,
    sl.website,
    sl.opening_hours,
    ST_Distance(
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      sl.location
    ) AS distance_meters,
    c.name AS city_name
  FROM sports_taxonomy st
  JOIN sports_locations sl ON sl.sport_id = st.id
  JOIN cities c ON c.id = sl.city_id
  WHERE st.name = p_sport_key
    AND sl.name NOT LIKE '% - %'
    AND ST_DWithin(
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      sl.location,
      p_radius_meters
    )
  ORDER BY distance_meters
  LIMIT 50;
END;
$$;

-- Teste da função:
-- SELECT * FROM get_nearby_locations('futebol', -20.3155, -40.3128, 5000);