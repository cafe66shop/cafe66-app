CAFE66 Complete Folder Setup Guide
===================================

Folder Structure:
- server.js                  -> Backend Node.js server (zero npm install needed)
- public/index.html          -> Mobile-sized User Platform (syncs with server.js + localStorage)
- public/admin.html          -> Admin Panel (Passcode: Anand@991)
- netlify-single/index.html  -> Single-file version for Netlify drag & drop (?admin=1)
- data/                      -> Customer data (cafe66-db.json) yahan automatically save hota hai

Kaise Chalayein (Full-Stack Mode - Recommended for Customer Data Safety):
1. Terminal / Command Prompt ko is folder (cafe66-complete-setup) mein kholein.
2. Type karein: node server.js
3. Browser mein kholein:
   - User App    : http://localhost:3000/
   - Admin Panel : http://localhost:3000/admin.html  (Passcode: Anand@991)

Customer Data Backup:
- data/cafe66-db.json file ki regular copy apne computer ya safe folder mein rakhein.
