# Modificări V10

- Panoul cu premii și câștigători este mai lat, cu două coloane pe desktop, astfel încât toate cele 8 premii să fie vizibile fără scroll la rezoluții desktop uzuale. Pe ecrane mici, scrollul rămâne disponibil.
- Butonul ADMINISTRARE a fost eliminat exclusiv din pagina /extragere.
- Extragerea rezervă un câștigător unic în Firestore. E-mailul nu pleacă la extragere.
- După afișarea rezultatului, apare butonul CONFIRMĂ CÂȘTIGĂTORUL ȘI TRIMITE VOUCHERUL.
- Confirmarea este salvată în Firestore înainte de expedierea voucherului prin Brevo. Dublul clic nu produce o nouă extragere.
- Necesită BES_EMAILS_ENABLED=true și configurația Brevo existentă. În modul demonstrativ local nu se expediază e-mailuri.
- Atenție: câștigătorii extrași în versiunile vechi, înainte de acest flux, pot avea deja e-mailuri expediate.
