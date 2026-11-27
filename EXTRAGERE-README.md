# Extragere BES 2026

Pagina: /extragere (și /extragere/).

Publicare: înlocuiește fișierele proiectului cu cele din acest pachet, păstrând variabilele de mediu existente. Configurația cron din vercel.json a rămas neschimbată.

Deschidere locală: extragere/index.html rulează în mod demonstrativ, cu 12 participanți fictivi. Nu citește Firebase și nu trimite e-mailuri. Pentru extrageri reale publică pe Vercel și autentifică-te ca administrator.

Date reale: API /api/lottery citește bes_registrations și acceptă numai checkedIn=true sau checkedInAt. Stochează câștigătorii în bes_lottery_2026/main și previne dubla atribuire prin tranzacții Firestore.

Voucher: după extragere generează un cod BES-V-... unic aleatoriu și trimite e-mail nominal prin Brevo, folosind BREVO_API_KEY, BES_BREVO_SENDER_EMAIL, BES_BREVO_SENDER_NAME și BES_EMAILS_ENABLED=true. În cazul unei erori de trimitere, starea devine review. Nu retrimite automat, pentru a evita duplicatele la răspunsuri ambigue. Verifică logurile Brevo și Firestore înainte de retrimitere.

Test: testează întâi cu o bază Firebase separată sau participanți fictivi. Extragerile reale sunt definitive.
