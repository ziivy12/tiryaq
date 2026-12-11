-- applied 2026-12-11 as migration tiryaq_init (project zbm-lobby-screen)
-- schema tiryaq: hits (rate limit), cache (verified explanations, 120 days)
-- RPCs (service_role only): tiryaq_hit(ip, op) 60/h · 250/day per IP · 6000/day global; tiryaq_cache_get(k); tiryaq_cache_put(k, v)

-- applied 2026-12-11 as migration tiryaq_admin_analytics: admin page (/admin/)
-- tables: tiryaq.events (anonymous views/actions: random device id, no IP), tiryaq.trl (rate limit 300/h per IP hash),
--         tiryaq.site (cfg jsonb = look settings, pin_hash bcrypt), tiryaq.sessions, tiryaq.login_fails
-- RPCs (anon): tiryaq_track(p), tiryaq_config(), tiryaq_admin_login(pin), tiryaq_admin_logout(token, all),
--              tiryaq_admin_pin(token, old, new), tiryaq_admin_cfg(token), tiryaq_admin_save(token, cfg), tiryaq_admin_stats(token, from, to)
