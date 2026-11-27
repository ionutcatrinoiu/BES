# BES V12

- Textele din stânga folosesc dimensiunile de bază ale paginii de intro.
- Contoarele pentru prezenți, eligibili și premii sunt ușor mărite.
- Cardul de extragere folosește zone fixe pentru titlu, cod BES, câștigător, instituție și buton.
- După fiecare extragere reală, serverul încearcă imediat trimiterea voucherului.
- MOD TEST ACTIV implicit: toate voucherele se trimit la ionut.catrinoiu@avvero.ro, nu la câștigători. E-mailul conține datele câștigătorului real.
- Pentru trimitere către câștigători, configurați BES_LOTTERY_LIVE_EMAILS=true în Vercel și redeploy.
- În administrare, coloana Câștigător afișează bifa doar după acceptarea mesajului de Brevo. În modul test, bifa indică trimiterea către organizator, nu către participant.
- Nu au fost schimbate cron joburile sau regulile de selecție a participanților.
