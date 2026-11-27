# Test e-mail voucher BES

1. Încarcă toate fișierele în proiectul Vercel și așteaptă deploymentul Production Ready.
2. Verifică BES_EMAILS_ENABLED=true, BREVO_API_KEY și datele expeditorului.
3. Autentifică-te pe https://bes-event.vercel.app/extragere cu contul de administrator.
4. Apasă TRIMITE VOUCHER DE TEST. Destinatarul este fix: ionut.catrinoiu@avvero.ro.
5. Verifică Inbox și Spam. E-mailul are subiectul [TEST] Voucher nominal BES 2026.

Testul folosește Brevo real. Nu modifică baza de date, nu marchează premii ca acordate și nu declanșează extrageri. Confirmarea din pagină înseamnă că Brevo a acceptat solicitarea, nu că mesajul a ajuns în Inbox.
