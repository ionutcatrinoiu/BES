# BES 2026: e-mailuri reale

Extragerile reale trimit voucherul la adresa de e-mail înregistrată a câștigătorului. Variabila BES_LOTTERY_LIVE_EMAILS nu mai controlează această rută.

În Vercel Production trebuie să existe BES_EMAILS_ENABLED=true, BREVO_API_KEY și configurarea expeditorului Brevo. După încărcarea arhivei, așteaptă deployment Ready.

Endpointurile de test rămân separate și trimit doar la adresa de test, dar fără prefixul [TEST BES] în subiect.

Protecțiile de autentificare, verificarea e-mailului, confirmarea câștigătorului și evitarea retrimiterii aceluiași voucher rămân active. Extragerile reale nu trebuie folosite pentru teste.
