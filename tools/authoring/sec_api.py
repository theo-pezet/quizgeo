# Sources : OWASP API Security Top 10:2023 (toujours la dernière édition le 30 décembre 2026), Webhook Security, SSRF Prevention
# et GraphQL Cheat Sheets, OWASP File Upload, WHATWG URL, Stripe (idempotence). Cas de l'extraction en masse : inventé.
from seclib import *

card('valid-but-not-normal','Valid but not normal','Each request is well formed, authorized, accepted, and yet the whole makes no sense: 9,000 files read in one night by an employee who opens 40 a day. Technical checks look at one request. You also need to know what is usual for this account, this hour, this function, and react to the gap.','A town hall account that consults 300 communes.','Requests that are each correct, but whose quantity or sequence calls for an explanation.')
card('harvest-drop-by-drop','Harvest drop by drop','To copy a whole base without triggering a limit, one goes slowly, from many accounts, for weeks. The limit per minute sees nothing. Add up per account and per organization over a day and a month, look at who covers the whole list in order, and ask which use needs so many different files.','2 files a minute: 2,880 a day, 86,400 a month.','Copying everything slowly, in order to remain under the instantaneous limits.')
card('count-what-goes-out','Count what goes out','Ten requests can bring out ten lines or ten million, depending on the size of the page asked for. Limit the lines per answer on the server, whatever the request demands, and count the lines given to each account. It is the quantity of data which leaks, not the number of calls.','?limit=100000 accepted: one call, the whole customer file.','Measuring the quantity of data delivered rather than the number of calls.')
card('price-of-a-request','Price of a request','Two requests do not cost the same: one reads a line, the other sorts a million, sends an SMS or calls an AI billed by use. Give each one a price in points, and each account a budget. Also limit what one request may cost, and how many run at once, otherwise a whole budget spent in a second still fills the server.','Reading: 1 point. Export: 500. SMS: 50.','Weighing each operation by what it consumes, and giving a budget to each account.')
card('many-in-one','Many in one','A single call may contain a hundred operations: a batch, or a GraphQL query that repeats the same field under a hundred names. The limit "5 tries per minute" counts one. Count the operations inside, limit depth and number, and forbid grouping for codes and logins.','One request, 100 codes tried: a1, a2, a3 and so on.','Grouping operations in a single call to escape a counter of calls.')
card('same-request-twice','Same request twice','The network drops after the payment: did it go through? The app tries again, and the customer pays twice. The app attaches a unique key to the intention; the server remembers the key with its result, and gives the same answer again without paying once more. The key belongs to one account and one content.','Key 7f3a already seen: answer kept, no new debit.','A unique mark that allows a call to be repeated without repeating its effect.')
card('check-and-write-together','Check and write together','Read the stock, then write it, in two steps: between the two, another request does the same, and the last ticket is sold twice. Make the condition and the change a single operation of the database, which says whether it succeeded. A check in the page or in the memory of one server is not enough.','update stock set n = n - 1 where id = 7 and n > 0','A condition verified by the very operation that makes the change.')
card('server-knows-the-price','Server knows the price','The app sends what the customer wants, not what it is worth. Price, discount, delivery cost and total are calculated again on the server from its own data. If the app also sends the total, use it only to compare, and to tell the customer that the price has changed.','Received: product 12, quantity 2. Price read in the database.','Amounts are recalculated from your own data, never taken from the request.')
card('steps-that-get-skipped','Steps that get skipped','The page leads from the cart to the payment, then to the confirmation. Whoever writes the requests goes straight to the last one. Each step must check on the server that the previous one really took place, for this order, with these amounts. The order of the screens protects nothing.','POST /orders/81/confirm without any payment.','Calling the end of a process directly without having gone through the middle.')
card('discounts-that-pile-up','Discounts that pile up','Each rule is right on its own: a code, a loyalty voucher, a refund, free delivery. Together they give a negative total, or a refund greater than the payment. Write what combines with what, set a floor, and test the mixtures: apply, cancel, apply again, refund a part, then the whole.','100 paid with a 20 voucher, 120 refunded.','Advantages each acceptable, whose combination makes the shop lose money.')
card('yesterdays-true-message','Yesterday\'s true message','A notice from a payment service, correctly signed, can be copied and sent again the next day: the signature is still right. Check the signed date, refuse what is too old, and remember the identifiers already handled. Without that, a single real payment validates several times.','Signed at 10:00, received again at 18:00: refused.','Presenting again an authentic notification in order to trigger its effect a second time.')
card('signed-as-received','Signed as received','A signature covers exact characters. If your framework first turns the text into an object, then back into text, a space or an order changes, and the check fails. Look at what your supplier signs: often the raw body, sometimes a list of fields. If it is the body, keep it as received, check it, and only then read it.','{"a": 1} and {"a":1}: same meaning, two signatures.','Checking exactly what the sender signed, before any transformation.')
card('another-spelling','Another spelling','The same address can be written in several ways: in figures, in hexadecimal, shortened, in IPv6, or by a name that leads to it. A filter that looks for "127.0.0.1" in the text misses them. Let the network library translate, then compare the final numeric address with the forbidden ranges.','http://2130706433/ is 127.0.0.1.','Writing a forbidden address differently so that a text filter does not see it.')
card('address-that-changes','Address that changes','You check the address given, it is public; then you call it, and it now leads to your internal network: the name was changed between the two, or the site redirects. Check the address really used at the moment of connection, call that very one, and do not follow redirects without a new check.','Check: a public address. Call, a second later: 10.0.0.5.','A destination that was right when checked, and different when used.')
card('single-exit','Single exit','Rather than hoping that each program checks its addresses, make outside calls go through one guarded exit that knows the authorized destinations, and forbid the rest at network level. A mistake in the code then has little effect. It also makes a record of who contacted what.','The image service can reach two domains, and nothing internal.','One controlled way out of the servers, which refuses unknown destinations.')
card('forgotten-version','Forgotten version','Version 3 checks rights; version 1 is still running for an old app, without the corrections. Attackers try /v1, /beta and /internal. Keep the list of what is open, with an owner and an end date, measure who still uses it, and correct all living versions, not only the latest.','/v3 refuses, /v1 answers with everything.','An old entry which is still in service, without the protections of the new one.')
card('partner-is-a-stranger','Partner is a stranger','We check the form of the customer, then trust the answer of a partner entirely. If it is hacked or mistaken, its text, its amounts, its addresses enter your home. Check form, size and plausibility, escape before displaying, set a time limit, and decide what you do when it does not answer.','The weather service returns a name containing HTML.','Treating data from another company with the same caution as a form.')
card('opened-in-quarantine','Opened in quarantine','Reading an image or a document from a stranger means running complex code on hostile data. Do it on a separate machine, without secrets, without network, with limits of time and memory, then keep only a new file made from it. If the reader is attacked, it finds nothing.','The photo is remade in a box that knows no password.','Processing received files in an isolated place that has nothing to lose.')
card('app-keeps-no-secret','App keeps no secret','A key placed in a mobile app or a page is readable by whoever has the app. It says at best "this comes from a copy of our app", and even that can be imitated. Rights must come from the person who is logged in. Keep the real keys on your server, and limit what the public key can do.','Key found in ten minutes in the installed file.','Whatever is delivered to the public can be read, including the keys inside it.')
card('assistant-that-orders','Assistant that orders','More and more requests come from AI assistants acting for a person. Give them their own access, distinct from the person\'s, with limited rights, a ceiling, and an end. Serious acts go back to the person. In your records, the two must be told apart: who wanted, who did.','Assistant of Ana: reads orders, buys up to 50 euros.','Giving a program that acts for somebody a separate, limited access.')

q(TX('Usual: 40 files a day per employee. What do you think of this?','''
account  hour   files  results
paul     02-05  9,200  all allowed
paul     09-17     38  all allowed
''',['Probably a copy of the base, to be checked','Nothing, since each request was authorized','A fault: the night should have been refused','Proof that Paul is selling the information'],'Each reading is permitted, the whole is not normal. The account may have been stolen: suspend it, contact Paul by another way, look at the files read. Accuse nobody for the moment.'),
  Q('An API checks the form, the login and the right on each request. Which attack does it still let through?',['An abuse made up of authorized requests','A request without any login information','A request for the file of another account','A request whose form is not the right one'],'The other three are precisely what it checks. The abuse of volume or sequence is seen by looking at many requests together.'))
q(Q('Limit: 60 requests per minute. A script makes 2 per minute, each one bringing back a different file. How many files does it have after 30 days?',['86,400','2,880','3,600','1,440'],'2 x 60 x 24 x 30. It never approaches the limit. A ceiling per day and per month, set according to real needs, would have stopped it.'),
  Q('Which sign best distinguishes a slow copy from an ordinary use?',['It covers the files in order, without coming back','It takes place with a very recent browser','It sometimes makes a mistake of address','It is made by an account that has a name'],'A person goes back, searches, opens the same customers. A copy goes through everything once. The sign is a reason to look, not a condemnation: an audit may do the same.'))
ok(2*60*24*30,86400)
q(J('The number of lines asked for comes from the address. What does this code print?','''
const base = Array(50000).fill(0)
const list = limit =>
  base.slice(0,
    Math.min(limit, 100))
console.log(list(100000).length)
''',['100','50000','100000','0'],'The server lowers the request to 100. Also check that the limit is a positive integer: here, -1 would give 49,999 lines.'),
  TX('Two accounts, the same limit of 100 calls per day. Which one should be looked at?','''
account  calls  lines returned
A           96             410
B           12       1,180,000
''',['B: few calls, but over a million lines','A: it is almost at the daily limit','Both: they are too close to 100','Neither: both are under the limit'],'The limit counts calls, and B needs only twelve. Count the lines delivered, and limit the size of a page.'))
q(Q('A form sends an SMS code on each request, without a limit. No data leaks. What is the risk?',['A bill, by thousands of paid messages','None, since no information is going out','A slower page for the honest visitors only','A theft of the SMS already sent to people'],'A script asks for codes for numbers that sometimes earn the attacker a share. Limit per number, per account, per country and per day, and put an alarm on the spending.'),
  Q('An AI assistant is open to all on your site, billed by use. Which protection do you put first?',['A budget per visitor, and a total ceiling','A sentence that asks people to be reasonable','A more powerful model, which answers quickly','A longer answer, so as to have fewer questions'],'Someone will use it as a free service, or to harm you. The total ceiling protects the bill even when the limit per visitor is bypassed.'))
q(J('The login allows 5 calls per minute. One call contains 100 attempts. How many tries does the code count, repeats included?','''
const batch = Array.from(
  { length: 100 }, (_, i) => i)
let calls = 0, tested = 0
function api(codes) {
  if (++calls > 5) return
  for (const c of codes) tested++
}
for (let k = 0; k < 8; k++)
  api(batch)
console.log(tested)
''',['500','5','800','100'],'Five calls pass, with 100 tries each. Count the operations, not the envelopes, and refuse grouping for codes.'),
  TX('This GraphQL query is a single call. What does it try to do?','''
{ a: login(code: "0001") { ok }
  b: login(code: "0002") { ok }
  c: login(code: "0003") { ok } }
''',['Test several codes with a single call','Open the session of three customers','Repeat a call lost on the network','Read the list of all valid codes'],'The names a, b and c allow the same field to be repeated. With a thousand names, a thousand tries. Limit the number per query, or take the login out of it.'))
q(J('The app sends the same payment again after a cut. What does this code print?','''
const done = {}
let paid = 0
function pay(key, amount) {
  if (done[key]) return done[key]
  paid += amount
  return done[key] = "ok"
}
pay("7f3a", 40)
pay("7f3a", 40)
console.log(paid)
''',['40','80','0','ok'],'The second call finds the key and gives the kept answer. On a real server, reserve the key in the database before paying, and send it to the payment service too. Otherwise two simultaneous calls could both pay.'),
  Q('Who should create the key that avoids a double payment, and when?',['The app, once per intention to pay','The app, anew for each network attempt','The server, when the payment has succeeded','The bank, on the following working day'],'A new key per attempt would make each one a new payment. The key belongs to the purchase, even if the customer clicks twice. If the answer never comes, ask for the state of the payment before starting again.'))
q(J('Two buyers, one ticket. What does this code print?','''
let stock = 1, sold = 0
const wait = () =>
  new Promise(r => setTimeout(r, 5))
async function buy() {
  if (stock > 0) {
    await wait()
    stock--
    sold++
  }
}
Promise.all([buy(), buy()]).then(
  () => console.log(sold, stock))
''',['2 -1','1 0','2 0','1 -1'],'Both see one ticket, wait, then take it. The check and the withdrawal must be a single operation of the database.'),
  Q('The database runs: update stock set n = n - 1 where id = 7 and n > 0. Two requests arrive together, with n = 1, and both are completed. What does PostgreSQL do, with its default settings?',['One changes the row, the other changes none','Both of them change the row, n becomes -1','Both of them fail, and n stays equal to 1','One waits until the next day to be executed'],'The second writing waits for the first, checks the condition again, and finds n = 0. Other databases may return an error instead: plan for it. The code must then read the number of rows changed, and tell the second buyer.'))
q(J('The app sends the unit price. What does this order cost?','''
const products = { 12: 80 }
const order = {
  id: 12, qty: 2, price: 1 }
const total =
  products[order.id] * order.qty
console.log(total)
''',['160','162','80','2'],'The price received is ignored, that of the database is used. With order.price, the customer would have paid 2.'),
  Q('The app sends the total displayed, and the server finds another. What does it do?',['Refuse, and show the right total','Accept the total sent by the app','Take the average of both the totals','Accept the lowest, as a gesture'],'It is perhaps an attack, more often a price changed since the page was opened. The customer must agree to the true amount before paying.'))
q(TX('This shop only prepares orders which are paid. What is missing on the server?','''
POST /orders/81/confirm
state of the order: "in the cart"
answer: 200, parcel in preparation
''',['Checking that the order has been paid','Checking that the customer has a name','Checking that the page is encrypted','Checking that number 81 does exist'],'The screens followed one another, not the server. Confirming requires the state "paid", set by the payment service itself.'),
  Q('Registration in three steps: email, code, then password. Someone calls step 3 directly, with the email of another person. What must the server verify?',['That this session proved this email, recently','That the password has at least one capital','That step 3 was displayed on the screen','That the email is written in lower case'],'Otherwise the account is created with an address that was never proved. The passage of each step is recorded on the server, tied to this session.'))
q(J('Two discounts are applied. What does this code print?','''
let total = 30
const codes = [20, 15]
for (const c of codes) total -= c
console.log(total)
''',['-5','0','30','15'],'Each code is valid, their sum exceeds the cart. Depending on the rest, the order would be free, or would give rise to a refund. Set a floor at 0, and decide whether they can be combined.'),
  Q('An order of 100 was paid 80, with a voucher of 20. The customer returns everything. How much money do you give back at most?',['80, and the voucher as your rule provides','100, since it is the value of the goods','120, the goods and the voucher together','20, because the voucher has been used up'],'Never more money than was received. Also test the partial returns: their sum must not exceed 80 either.'))
q(TX('The signature of both notices is right. What do you do with the second one?','''
10:00  id evt_5  signed at 10:00
       "order 81 paid", handled
18:00  id evt_5  signed at 10:00
       "order 81 paid"
''',['Not handle it: evt_5 is already done','Handle it: its signature is a right one','Handle it, but for half of the amount','Block the payment service from now on'],'It may be a copy sent by an attacker, or a harmless repeat by the service. In both cases, one payment has one effect.'),
  Q('Why should the date be inside the signed part of the notice?',['Otherwise an attacker can write a fresh one','Otherwise the notice would weigh much more','So that the customer can read it on their bill','So that the server can sort them by the hour'],'A date outside the signature is changed without breaking it. Inside, it is authentic: you can refuse what is more than a few minutes old.'))
q(NJ('This CommonJS file runs in Node.js. The text received is turned into an object, then into text again. What does this code print?','''
const c = require("crypto")
const sign = t => c.createHmac(
  "sha256", "key").update(t)
  .digest("hex")
const raw = '{"id": 7, "ok": true}'
const again = JSON.stringify(
  JSON.parse(raw))
console.log(
  sign(raw) === sign(again))
''',['false','true','undefined','An error'],'JSON.stringify removes the spaces, and the signature covers the characters. Keep the raw body, check it, then read it.'),
  Q('A service signs the raw body of its notices. Your check fails for one in ten. A colleague proposes to switch it off. What do you look at first?',['Whether the raw body is really checked','Whether the notices arrive in the evening','Whether the secret should be made shorter','Whether customers complain about refusals'],'Accents, spaces or the order of the fields change when the text is rebuilt. Without a check, anyone could declare an order paid.'))
q(J('What does this code print?','''
const h = u => new URL(u).hostname
console.log(
  h("http://2130706433/"),
  h("http://0x7f.1/"))
''',['127.0.0.1 127.0.0.1','2130706433 0x7f.1','127.0.0.1 0x7f.1','An error on the first one'],'Two spellings of the local machine. A filter that searches the text for "127.0.0.1" does not see them before the translation.'),
  J('A filter refuses addresses that contain "localhost" or "127.". What does it print?','''
const bad = u =>
  /localhost|127\\./.test(u)
console.log(
  bad("http://127.0.0.1/"),
  bad("http://[::1]/"),
  bad("http://2130706433/"))
'''.replace('\\\\','\\'),['true false false','true true true','true true false','false false false'],'::1 is the local machine in IPv6, and the number too. Compare the final numeric address with the reserved ranges, instead of searching for words.'))
q(TX('The server checks, then calls. What happened?','''
check  img.example -> public address
       accepted
call   img.example -> 10.0.0.5
''',['The name now leads to another address','The check was too slow to finish','The image was moved by its author','The server used another language'],'Whoever manages the name can change where it leads at any time. Resolve once, check this address, and connect to that very one.'),
  Q('The address given is public and allowed. The site answers: "302, go to http://10.0.0.5/". What do you do?',['Not follow it without checking it again','Follow it, as the first one was allowed','Follow it, but only during the first call','Follow it, if the answer comes in HTTPS'],'The redirect is written by the outside site: it is a new address from a stranger. The simplest thing is often to refuse any redirect.'))
q(Q('A function must fetch images from any site. Which measure holds even if its code is mistaken?',['A network that prevents it going inside','A comment recalling the rule in the code','A longer list of the forbidden words','A message shown to the person who asks'],'The machine that fetches images can reach the Internet, but neither the database nor the internal addresses. The mistake of a line then opens little.'),
  Q('Your servers only need to contact three partners. How do you write the exit rule?',['These three allowed, everything else refused','The known bad sites refused, the rest allowed','Everything allowed, with a monthly reading','Everything refused, partners included'],'The list of permitted destinations is short and known. That of dangers has no end. The refusals also become a good alarm: who tried to go out?'))
q(TX('What do you do first?','''
        rights   calls    owner
        checked  per day
/v3     yes      410,000  Ines
/v2     yes        9,000  Ines
/v1     no            35  nobody
''',['Close /v1, or put the checks there','Improve /v3, as it is the most used','Rewrite /v2 in order to reach /v3','Nothing, as 35 calls are negligible'],'Few calls can be enough to take a lot of data. See who makes them: an old partner, or somebody curious. Close or correct, and write down an owner.'),
  Q('How do you find the forgotten addresses of your API?',['Compare code, logs and the official list','Read the documentation of the latest version','Ask customers for the addresses they know','Wait for an attacker to point them out'],'The code and the settings show what is in service, the logs what is called, the list what is thought to be open. An old address that nobody calls leaves no line in the logs.'))
q(J('A partner sends the name of a city. How does your page behave?','''
<p id="p"></p>
<script>
  const answer = {
    city: "<b>Lyon</b>" }
  p.textContent = answer.city
  console.log(p.children.length)
</script>
''',['0','1','Lyon','undefined'],'The text of the partner is displayed as it is, without becoming HTML. If it had been hacked, its code would not run in your home.'),
  Q('The partner that says "customer solvent or not" no longer answers. What does your code do for a sale on credit of 5,000 euros?',['Hold the sale, and say why','Accept it, so as not to lose it','Accept it, if it was a Monday','Refuse this customer for good'],'Without an answer, we do not know. Accepting would mean that an attacker only has to make the partner fail. For a purchase of 5 euros, another choice is defensible: decide it beforehand.'))
q(Q('Users send photos, which your server resizes. Where do you do this work?',['On an isolated machine, without secrets','On the server that holds the database','In the page of administration, by hand','On the server of payments, at night'],'Image readers have flaws, regularly. If one is exploited, the attacker finds an empty box, without a network and without a key.'),
  Q('A tool rebuilds each photo from its pixels, and is set not to copy the metadata. Why keep this new image, rather than the original?',['What was hidden in the file is mostly lost','The new image is always of a better quality','The original belongs to the person who sent it','The browser refuses to display an original'],'Comments, position of the phone, content added at the end: the new file contains mainly the pixels. The work itself is to be done in isolation, as it reads the original.'))
q(Q('A key with every right on the SMS service is placed in the mobile app. "The code is compiled, nobody will see it." What do you answer?',['The app is in their hands: the key too','True, if the app is also well protected','True, if the key is longer than usual','The key is hidden, unless it is a tablet'],'Whoever owns the phone can read the file, and often the exchanges of their own app. The app must ask your server, which knows the person, applies the limits, then uses the key.'),
  Q('Your API receives the public key of the app and nothing else. What do you know about the sender?',['Almost nothing: anybody can copy it','That it is a customer who has paid','That it is the official app for certain','That it is a person and not a robot'],'The key helps to sort and to cut a version. It identifies neither a person nor a machine. Rights come from the login.'))
q(Q('Ana authorizes an AI assistant to order for her. Which access do you give it?',['Its own, limited in amount and in time','The password of Ana, changed afterwards','The open session of Ana, without a limit','An administrator access, as it is precise'],'We can then withdraw it without touching the account of Ana, set a ceiling, and see in the records what came from the assistant.'),
  Q('An assistant places an unusual order, after having read a web page that contained instructions. What limits the damage the most?',['A confirmation by Ana above a ceiling','A sentence asking it to ignore the pages','A second assistant, with the same rights','A quicker assistant, with a better memory'],'The instructions hidden in a page may pass. The ceiling and the agreement of the person do not depend on the good will of the model. Show her the amount and the recipient.'))

case('Everything was authorized',
 TC('An invented case. A public register can be consulted by 12,000 agents of towns. On Monday, the figures of one account:','''
account     agent of a small town
usual       30 files a day
Saturday    61,000 files, from 1 to 6
towns seen  4,100 (hers: 1)
errors      none
''',[
  S('What do you see?',['An authorized account copies the register','An agent who is late with her weekend work','A breakdown of the search in the register','An attack that has failed, without any error'],'No error, because every reading was permitted. The number, the hour and the 4,100 towns have no ordinary explanation.'),
  S('What do you do first?',['Suspend the account, and keep the logs','Send a message to the agent, and wait','Close the register to the 12,000 agents','Delete the files that have been consulted'],'The agent is probably a victim: her password may have been stolen. Suspending one account is quick and can be undone. The logs will tell what left.'),
  S('Which rule would have stopped it early, without hindering the other agents?',['Hers alone by default, and a daily ceiling','A longer password for each of the agents','A limit of 1,000 files a minute per account','A closing of the register on the Saturday'],'She needs one town. 61,000 files in five hours is about 200 a minute on average: a limit of 1,000 would probably have seen nothing. A ceiling near real use would have stopped it, and the others can still work on Saturday.')],
 'The question is not only "may they?", but also "why so many?".'),
 TC('An invented case. A public register can be consulted by towns and auditors. An alert about one account:','''
account     auditor, national office
usual       200 files a day
Tuesday     9,000 files, from 9 to 17
towns seen  80, all in her mission
mission     signed
''',[
  S('What do you think of it?',['Unusual, with a plausible explanation','A theft: 9,000 is much more than 200','Nothing to look at: she is an auditor','A fault in the counter of the auditors'],'The 80 towns are those of the mission. It is worth a check all the same: a call to her office takes two minutes.'),
  S('Do you suspend the account?',['Not before the call, but it is watched','Yes, because of the volume, at once','Yes, for the time of the whole audit','No, and her alerts are switched off'],'The clues point to an honest use. Suspending would stop a legitimate job. Switching off the alerts would make her account the ideal target.'),
  S('What do you put in place for the next audits?',['A raised ceiling, for 80 towns, with an end','A permanent access without limit for audits','A copy of the register, sent by email to her','A list of colleagues allowed to lend accounts'],'The exception is announced, limited to its subject and to its dates. What goes beyond it raises the alarm again.')],
 'An unusual figure calls for a question before a sanction.'))
ok(61000/300,203.3,.5)

case('One ticket for two',
 JC('A concert sells its last places. The code of the server:','''
let left = 1
const tickets = []
const save = () =>
  new Promise(r => setTimeout(r, 5))
async function buy(who) {
  if (left < 1) return
  await save()
  left = left - 1
  tickets.push(who)
}
Promise.all([buy("Ana"), buy("Bob")])
  .then(() => console.log(
    tickets.sort().join()))
''',[
  S('What does this code print?',['Ana,Bob','Ana','Bob','Nothing at all'],'Both pass the check before the first one has finished. At the opening of a sale, thousands of requests arrive in the same second.'),
  S('Which correction do you choose?',['One operation in the database: if left > 0','A second check, just after the first one','A shorter wait, of 1 ms instead of 5 ms','A button that is disabled after the click'],'The database makes the condition and the withdrawal inseparable, whatever the number of servers. The others leave the fault: two buyers can still pass the checks before either of them has finished, from two different devices.'),
  S('How do you check it?',['Send 50 purchases together for one place','Buy one ticket slowly, then another one','Read the code again with two colleagues','Wait for the next sale, and count tickets'],'Exactly one must succeed, and the other 49 receive a clear refusal. Repeat the test several times: a fault of order does not appear each time.')],
 'Between "there is one left" and "I take it", nobody must be able to slip in.'),
 JC('A wallet allows 100 euros to be transferred. The customer sends two requests at once. The code after a correction:','''
let balance = 100
const sent = []
function withdraw(n) {
  if (balance < n) return false
  balance -= n
  return true
}
async function transfer(to) {
  if (!withdraw(100)) return
  sent.push(to)
}
Promise.all([transfer("A"),
  transfer("B")]).then(() =>
    console.log(sent.join(), balance))
''',[
  S('What does this code print?',['A 0','A,B -100','A,B 0','B 100'],'Here the check and the withdrawal are done without a pause between them: in JavaScript, nothing slips in. The second one is refused.'),
  S('The site goes from one to three servers, each with this variable. Is it still right?',['No: each server has its own balance','Yes: the function has not been changed','Yes: three servers make it three times safer','No: JavaScript refuses to run three times'],'The guarantee was valid within one program. With several, the shared place is the database: the condition must be there.'),
  S('The bank then confirms that the transfer to A was refused. What do you do?',['Give the 100 back, once, with a trace','Try again without end, until it passes','Leave the balance at 0, and say nothing','Send the 100 euros to B in replacement'],'Without a clear answer from the bank, ask it first: the money may have left. Record the state: withdrawn, sent, refused, given back. And the same key for each attempt, so as never to pay twice.')],
 'A guarantee is valid for a place: know which one.'))
js('billet',X[-1]['code']['src'],'Ana,Bob');js('virement',X[-1]['variants'][0]['code']['src'],'A 0')

case('The preview that looks inside',
 JC('A tool displays a preview of a link given by the user. The server fetches the page. The filter:','''
const ok = u => {
  const h = new URL(u).hostname
  return h !== "localhost" &&
    !h.startsWith("10.") &&
    !h.startsWith("127.")
}
console.log(
  ok("http://169.254.169.254/"),
  ok("http://0x7f.1/"))
''',[
  S('What does this code print?',['true false','false false','true true','false true'],'0x7f.1 is translated into 127.0.0.1, then refused: reading the translated address was a good idea. But 169.254.169.254, where many clouds give information about the machine, was forgotten.'),
  S('A user gives http://inside.evil.example/, a name that leads to 10.0.0.5. What happens?',['The filter lets it pass: it reads a name','The filter refuses it, thanks to the "10."','The name is refused, as it is in English','The server asks the user for an explanation'],'The filter looks at the name, not at the numeric address behind. You must resolve the name, check the address, then connect to this one.'),
  S('Which solution do you choose for the long term?',['An isolated machine, public addresses only','A filter with a few more conditions added','A message that reminds users of the rules','A preview reserved for links in https only'],'The network of this machine cannot go inside, even if the code is wrong. The check of the final address and the refusal of redirects come in addition.')],
 'Filter the real destination, and cut the way to the inside.'),
 JC('Another tool only calls partners. The filter:','''
const partners =
  ["pay.example"]
const ok = u => {
  const x = new URL(u)
  return x.protocol === "https:"
    && partners.includes(x.hostname)
}
console.log(ok(
  "https://pay.example@evil.test"))
''',[
  S('What does this code print?',['false','true','An error','undefined'],'What comes before the @ is a user name: the real machine is evil.test. The library reads it correctly, where a search in the text would have been fooled.'),
  S('Is this filter better than a list of forbidden names?',['Yes: it says what is allowed, by the exact name','No: it knows only one partner, which is too few','No: it ought to list the forbidden sites as well','Yes, but only because it is a little shorter'],'When the list of destinations is known, it is the best path. A new partner is added on purpose, after thinking.'),
  S('The partner answers with a redirect to http://10.0.0.5/. What must your program do?',['Stop there: this address is not allowed','Follow it, since the partner is a safe one','Follow it, but without sending a password','Remove the partner from the list for ever'],'The filter checked the first address only, and many tools follow redirects by themselves: switch this off. The partner may be hacked, or have an open redirect. Refuse, note it, and ask them.')],
 'A short list of permitted names is worth more than a long list of dangers.'))
js('aperçu A',X[-1]['code']['src'],'true false');js('aperçu B',X[-1]['variants'][0]['code']['src'],'false')

case('Paid, or not?',
 TC('A shop sends the parcel when it receives "payment ok" at /notice. The logs of the day:','''
10:02  evt_5 order 81 signature right
10:02  -> parcel 1
15:40  evt_5 order 81 signature right
15:40  -> parcel 2
amount paid at the bank: once
''',[
  S('What happened?',['The same notice was handled two times','The customer paid for the order twice','The signature was imitated at 15:40','The bank forgot to count a payment'],'The identifier evt_5 is the same: it is the same notice. Repeat by the payment service, or copy by somebody: the result is the same.'),
  S('Which correction do you make?',['Note the notice and the order as handled','Refuse all the notices after 15 o\'clock','Ask the customer to confirm by an email','Send the parcel only on the second notice'],'Both, in the same operation as the change of state. The identifier stops repeats of one notice; the state of the order stops a second parcel if two different notices concern the same payment.'),
  S('Should a repeated notice receive an error?',['No: a normal answer, else it comes back','Yes: the sender must know its mistake','Yes: an error stops the attackers cold','No: no answer at all, to save the time'],'Many payment services repeat for hours or days if they do not receive a success. A known notice, correctly signed, is not a fault: we confirm that it was received.')],
 'A true message can arrive twice. Its effect must take place once.'),
 TC('Another shop. The page of thanks triggers the parcel. The logs:','''
POST /thanks?order=90   customer
  -> parcel sent
POST /notice order 90   nothing
bank: no payment tried for order 90
''',[
  S('What happened?',['The last page was called without a payment','The notice of the bank was lost on its way','The bank confirmed before the parcel left','The bank refused the card of the customer'],'No payment was even tried. The page of thanks is an address like any other: whoever knows it can call it.'),
  S('What must trigger the parcel?',['A signed notice that says paid, or the bank','The page of thanks, if it is well hidden','The page of thanks, with a random number','A click by the customer on "I have paid"'],'The proof goes from server to server, for this order, with the right amount and currency. A signed notice can also announce a failure. The page displayed to the customer is only information.'),
  S('The notice sometimes takes two minutes. What does the page of thanks display?',['Payment being checked, a message will follow','Order confirmed, so that the customer is happy','Payment refused, please start again at once','A blank page, as long as the notice is missing'],'Say what we know. A false refusal would make them pay twice, and a false confirmation would send unpaid parcels.')],
 'What the browser says is a wish. What the bank says is a fact.'))

case('The version nobody closes',
 TC('A researcher writes: "/v1/users gives me every email address." The team is surprised:','''
/v1  2021  old app, "closed" in 2023
calls yesterday    1,140
 old app              40
 one address       1,100
rights checked     no
''',[
  S('Which line is the most worrying?',['1,100 calls from a single address','40 calls that come from the old app','The date of 2021 in the first line','The word "closed", put in quotes'],'The old app remains quiet. One address has been reading in series: perhaps the researcher, perhaps somebody else. Compare the dates with their message.'),
  S('What do you do within the hour?',['Close /v1, and keep all of its logs','Correct /v3, which is the most used','Thank the researcher, and close the file','Write a new documentation for the /v1'],'40 calls from an app abandoned since 2023 are not worth the customer file. The logs will help to estimate since when and how much, without always saying which addresses left.'),
  S('What would have shown that it was still open?',['A list of versions, compared with the logs','A longer address for each of the versions','A new message to the users of the old app','A second closing date, written in the plan'],'It was believed to be closed, and it was still being called. A closing is checked: call the address, look at the logs, and give each version an owner.')],
 '"Closed" is a fact to be checked, not a memory.'),
 TC('A mobile app is replaced by a new one. The old one uses /v1. The figures after six months:','''
day       calls to /v1
month 1        210,000
month 3         31,000
month 6          2,400
rights checked  yes
known flaw      none
''',[
  S('Must /v1 be closed today, as an emergency?',['No: fix a date, and warn those who remain','Yes: an old version is dangerous by nature','Yes: 2,400 calls are not worth the trouble','No: a version must never be closed at all'],'The rights are checked and no flaw is known. It is no reason to keep it for ever: each open version asks to be maintained.'),
  S('Who are the 2,400?',['To be looked at before setting the date','Robots, because people have all changed','Lost customers, who can be forgotten','Colleagues who are testing the old app'],'Old phones, a partner, a script: the answer changes the message and the delay. The logs often say the version of the app.'),
  S('A flaw is discovered in the shared code. What do you correct?',['All the versions that still answer','The most recent version, and no other','The version that has the most calls','None, since /v1 is going to be closed'],'As long as /v1 answers, it is attackable. If correcting it is too expensive, it is a good reason to bring its closing forward.')],
 'An open version is a maintained version, until its last day.'))

case('Who sent this code?',
 TC('A mobile app sends a code by SMS to confirm a number. The bill for the month:','''
usual             310 euros
this month     14,800 euros
numbers       97% abroad, same range
codes typed   0.4%
app version   key "app-2024"
''',[
  S('What is happening?',['Probably a script, to numbers that pay','Many foreign customers are arriving at once','The supplier has multiplied its price by 40','The customers mistype the code they receive'],'Almost nobody types the codes, and the numbers follow each other. It looks like a known fraud: the sending itself brings money to whoever shares the income of these numbers. To be confirmed with the supplier.'),
  S('The app key is changed. Does it stop?',['For a time: the new key is just as readable','Yes: the attackers no longer have any access','Yes, if the key is twice as long as before','No: a key is never checked by any server'],'The new key will be in the new app. It delays, and also cuts the honest people who have not updated.'),
  S('What do you put in place?',['Limits by number, country, day and cost','A more complicated code, with 12 figures','A message asking people not to abuse it','A code sent twice, so that it is received'],'Open only the countries where you have customers, set a ceiling of spending with an alarm, and replace the SMS where another proof is possible.')],
 'A function that costs money is a target, even without any data.'),
 TC('A site offers an AI assistant to its customers. The bill for the month:','''
usual             400 euros
this month      9,200 euros
accounts        71% from 3 accounts
questions       "translate this book"
flaw            none
''',[
  S('What is happening?',['Three accounts use it as a free service','The assistant is asking itself questions','The site has become famous in one month','A flaw gives access to the entire server'],'Nothing is forced: the assistant answers all that is asked. Long texts are billed to you.'),
  S('Which limit do you set first?',['A daily budget for each account','A ban on the word "book" in questions','A login limited to the working days','A shorter text on the welcome page'],'Three accounts then become three small bills. The words change, the budget holds. Add a total ceiling, in case accounts are created in series.'),
  S('How do you set the amount of the budget?',['From real use: well above most customers','At the lowest level, so as to spend nothing','At the level of the three biggest accounts','At random, then corrected after complaints'],'Look at what 99% of honest customers consume, and leave a margin. A limit that nobody honest meets needs no explanation.')],
 'Without a budget per person, it is the most greedy who sets your bill.'))
if __name__=='__main__':
    fin('sec-api-1','APIs and business logic','Expert level: valid requests that are not normal, mass copying, double payments, repeated messages, server calls to the inside, old versions and AI assistants as customers')
