# Sources : OWASP Authorization, Multi-Tenant Security et IDOR Cheat Sheets ; OWASP API1, API3 et API5:2023 ;
# RFC 9110 (403, 404), RFC 9111 (Cache-Control: private) ; documentation PostgreSQL (row security policies).
from seclib import *

card('right-on-each-field','Right on each field','Being allowed to see a person does not mean seeing everything about them. A colleague may read the name, not the salary. Decide field by field, for reading and for writing, and build the answer from a list of permitted fields. A new column then stays hidden until someone decides.','The API returns the profile, and with it the bank details nobody asked for.','Deciding what may be seen or changed inside an object, not only access to the object.')
card('limit-in-the-query','Limit in the query','Do not fetch an object and then ask yourself whether it was allowed. Put the owner or the company in the search itself: the invoice 1042 of this customer. If someone forgets a check later, nothing comes back. Best of all, one shared function adds this condition everywhere.','where id = 1042 and company_id = the one of the session','Searching directly among what the person may see, so that the rest does not come back.')
card('job-title-is-not-enough','Job title is not enough','"Doctor" does not say which patient. A title gives a kind of action; the link with the object says on which one: author, member of the team, treating doctor. Combine the two, and sometimes the moment. Otherwise you invent hundreds of titles, or each doctor sees all patients.','May edit: a member of the project, while it is open.','A function in the company must be completed by the link with the object concerned.')
card('refuse-without-revealing','Refuse without revealing','"Forbidden" confirms that the object exists. For something whose existence is private, the server can answer "not found" in both cases, with the same text and a similar delay. For the rest, a clear refusal helps honest people. Choose by object, and note the true reason in your logs.','/clients/acme: 404 for whoever has nothing to do with it.','Choosing between "forbidden" and "not found" according to what the answer betrays.')
card('export-as-a-back-door','Export as a back door','The page checks everything, then a button produces a file with all the rows. Exports, prints, reports and previews are often written apart, later, without the same rules. Make them use the same function for reading as the page. And limit the quantity: one click should not take everything out.','The list hides the closed files, the spreadsheet contains them.','Files produced for download often forget the rules of the screen.')
card('task-with-nobody-behind','Task with nobody behind','A job that runs at night has no logged-in person, and often every right. If it acts for somebody, it must carry their identity and check at the time of execution, not only when the button was pressed. Between the two, the person may have left the company.','A report requested on Monday, sent on Friday to a former employee.','Delayed work must know for whom it acts, and check again when it runs.')
card('link-that-is-a-key','Link that is a key','With "anyone who has the link", the address becomes a key. It is copied, forwarded, kept in histories. Make it long and random, limited in time, limited to reading, and easy to cancel. Show the owner the list of active links. For sensitive data, ask for an identity as well.','Quote shared until 15 March, reading only, 3 openings.','An address which opens on its own must expire, be limited and be cancellable.')
card('copy-kept-for-others','Copy kept for others','A cache keeps an answer to serve it again. If the address is the same for all but the content depends on the person, the next visitor may receive the page of the previous one. Mark personal answers private or no-store, and never let a rule of the CDN ignore this mark.','/account kept by the CDN: Tom sees the orders of Lea.','A stored answer served again to somebody else, with the data of the first person.')
card('rights-frozen-in-a-token','Rights frozen in a token','If the role is written in the token, it stays true until expiry, even after a dismissal. Keep such tokens short, and look up the current right for serious actions. It is a choice between speed and freshness: write down how long an old right may survive.','Role removed at 2 pm, token valid until 3 pm.','A permission copied at login goes on living after it has been withdrawn.')
card('clean-departure','Clean departure','Closing an account is not enough. The person also has open sessions, API keys, sharing links, automatic exports, invitations sent, an access at the suppliers. List all the ways in when they arrive, and you will know what to close when they go. Then check with their old access.','Account closed, but their key still reads the orders.','Withdrawing every way in, not only the login, when somebody goes.')
card('number-that-talks','Number that talks','An answer can betray without showing. "3 results hidden", a total, a delay, an error that says "address already used": by asking many questions, one deduces the content. Compute totals on what the person may see, and look at what the refusals teach.','Search "redundancy plan": 0 visible, 2 hidden.','Deducing private information from totals, messages or delays.')
card('parent-checked-child-forgotten','Parent checked, child forgotten','The address says /projects/7/files/42. The server checks project 7, then opens file 42, which belongs to another project. Each level must be linked to the previous one: file 42 must be in project 7. The same trap awaits comments, lines of an order, attached documents.','My project in the address, your file behind.','Verifying the container without verifying that the content is really in it.')
card('one-place-to-decide','One place to decide','If the rule is copied into 40 pages, one of them will be different. Write one function "may this person do this to this object?" and call it everywhere: pages, API, exports, jobs. It refuses if it does not know. A rule is then changed once, and tested once.','can(user, "refund", order) instead of 40 conditions.','A single function answers all the questions about permissions.')
card('table-of-who-can-what','Table of who can what','On one side the kinds of people, including the stranger; on the other the actions; in each box yes or no. The table is discussed with people who do not code, and becomes a list of tests. The "no" boxes are the ones that nobody tries by hand, and they are the ones that matter.','Trainee, delete an invoice: no. Tested at each change.','A grid of people and actions which serves as a rule, then as a test.')
card('two-accounts-to-test','Two accounts to test','Alone, you never see a leak: everything belongs to you. Create Ana and Bob in two different companies. Do everything as Ana, note the addresses, then replay them as Bob, then without login. Any answer with the data of Ana is a flaw. Automate this comparison.','The invoice of Ana, asked for by Bob: 404 expected.','Replaying the requests of one person with the session of another.')
card('support-in-your-place','Support in your place','To help, support opens the site "as the customer". It is useful, and dangerous: with one account, all customers. Ask for a reason, limit the time, forbid payments and changes of password, display a banner, and record the true person. The customer should be able to know.','Ines, for Ana, ticket 812, 15 minutes, reading only.','An employee who acts from the account of a customer, with limits and a trace.')
card('file-behind-the-page','File behind the page','The page asks for a login, but the PDF has its own address on a storage service open to all. Serve it through your check, or create a signed address valid for a few minutes, after the check. During this time, whoever has the address can open it: keep the duration short.','/invoices is protected, storage.example/inv-1042.pdf is not.','A document reachable by its own address escapes the control of the screen.')
card('open-channel','Open channel','A live connection stays open for hours. Checking the login at the start is not enough: each subscription asks for a right, "the room of this team", and this right can be lost along the way. Check on each subscription, and close or check again when a right changes.','Removed from the team at 10 am, still receives messages at noon.','A lasting connection needs a check per subject, and when rights change.')
card('service-that-lends-its-rights','Service that lends its rights','A small service with wide rights obeys whoever talks to it. A person without rights asks it to read a file, and it does so with its own. This trap is called the confused deputy. The service must act with the rights of the person who asks, or check them itself.','The print service reads any file, for anybody.','A powerful program used by someone weaker to do what they could not do alone.')
card('right-that-depends-on-state','Right that depends on state','The author may edit a quote, until it is signed. The buyer may cancel, until it is sent. Many rules depend on the step, not only on the person. Check the state at the moment of writing, in the same operation, otherwise two quick requests pass between the check and the change.','Invoice approved: even its author can no longer change the amount.','A permission which changes according to the step reached by the object.')

U='''
const user = { name: "Ana",
  city: "Lyon", salary: 41000 }
const seen = ["name", "city"]
const out = {}
for (const k of seen)
  out[k] = user[k]
user.iban = "FR76"
console.log(Object.keys(out).join())
'''
q(J('A profile is prepared for a colleague. What does this code print?',U,['name,city','name,city,salary','name,city,salary,iban','name,city,iban'],'Only the listed fields leave. The one added later stays out until somebody decides. With a list of forbidden fields, the new one would have left at once.'),
  J('The server applies the changes sent by the person to their own profile. What does it print?','''
const me = { name: "Ana",
  role: "guest" }
const sent = { name: "Lea",
  role: "admin" }
for (const k of ["name"])
  me[k] = sent[k]
console.log(me.name, me.role)
''',['Lea guest','Lea admin','Ana guest','Ana admin'],'The list of writable fields contains only name. The role sent is ignored. Reading and writing need two lists: we may see our role without being able to choose it.'))
q(J('Company 1 asks for invoice 1043. What does this code print?','''
const invoices = [
  { id: 1042, company: 1 },
  { id: 1043, company: 2 }]
const find = (id, company) =>
  invoices.find(i => i.id === id
    && i.company === company)
console.log(find(1043, 1))
''',['undefined','1043','2','An error on company'],'The company is part of the search: the invoice of another one does not come back at all. Nobody can forget to check it afterwards.'),
  Q('Where does the company number used in the search come from?',['From the session, kept by the server','From the address, sent by the browser','From a hidden field placed in the form','From a header added by the page itself'],'Everything that the browser sends can be changed. If the person belongs to several companies, they may choose one, but the server checks that they are a member of it.'))
q(Q('In a clinic, the role "doctor" gives access to the file of all the patients. Which rule is missing?',['The link between the doctor and the patient','A second role, for the doctors of the evening','A longer list of the pages open to doctors','A color that indicates the sensitive files'],'The role says what kind of action, the link says on whom. Plan the emergency too: an exceptional access, justified and reviewed afterwards.'),
  Q('A team has 140 roles, such as "editor of project 12, except budget". What does this reveal?',['The rules depend on objects, not on titles','The company has reached a very high level','The roles should be sorted alphabetically','Each person ought to have a role of their own'],'Each project creates its own roles. A rule such as "member of the project" replaces most of them, and follows arrivals and departures.'))
q(Q('In a business tool, the list of the customers of others is secret. A person asks for /clients/acme, which exists but is not theirs. What is the most discreet answer?',['404, the same as for a name that is unknown','403, with the text: this client is not yours','200, with a page that contains only the name','401, to ask the person to log in once again'],'403 would confirm that Acme is a client. The standard allows 404 to hide this. The delay and the text must be the same as for a real absence.'),
  Q('An employee opens a shared page of the intranet, without having the right. Everybody knows that this page exists. What do you display?',['A clear refusal, and how to ask for access','"Not found", in order to hide its existence','A blank page, without any other explanation','The page, with its text in a very light gray'],'There is nothing to hide here. A false "not found" would make people search for nothing, and call support. Discretion is kept for what is really secret.'))
q(J('The page hides closed files. What does the export contain?','''
const files = [
  { n: "A", closed: false },
  { n: "B", closed: true }]
const page = files
  .filter(f => !f.closed)
const file = files
  .map(f => f.n).join()
console.log(page.length, file)
''',['1 A,B','1 A','2 A,B','2 A'],'The export starts again from the full list, without the rule. Give both of them the same reading function.'),
  Q('How do you prevent an export from forgetting the rules of the page?',['Both go through the same reading function','The export button is hidden from visitors','The exported file is protected by a password','The rules are copied into the export by hand'],'A copy will differ at the next change. A single function is corrected once. A hidden button does not close the address of the export.'))
q(Q('On Monday, Tom requests a report of all sales, prepared on Friday. On Wednesday, he leaves the company. What should the task do on Friday?',['Check the rights of Tom, then stop','Send the report, since it was requested','Send the report to the manager of Tom','Prepare it with the rights of the server'],'The permission of Monday no longer holds. The task carries the identity of the person and checks it again when it runs.'),
  Q('A nightly task runs with all rights and prepares one file per customer. What is the danger of a mistake?',['It can mix customers without any refusal','It can be refused access to the database','It can only fail, and nothing will be sent','It can run a little longer than expected'],'With every right, a wrong condition triggers no alarm: the file simply leaves with the wrong rows. Restrict each step to one customer, and check the owner of each row before sending.'))
q(Q('A quote is shared by "anyone with the link". Which protection is the most useful if the link is forwarded by mistake?',['It expires, and it can be cancelled','It contains the name of the customer','It is displayed in a very small font','It is sent by email and not by phone'],'The mistake will happen. What matters is how long it lasts and whether it can be stopped. The name in the address would only add one more leak.'),
  Q('Medical results: the team proposes a link of 40 random characters, valid without login. What do you answer?',['A long link is not guessed, but it is copied','It is perfect: nobody can guess 40 characters','It is enough, if the page is not in the menu','It is better to use 80 characters than 40'],'Length protects against guessing, not against a forwarded message, a shared computer or a history. For health, the person must also prove who they are.'))
q(TX('The page /account shows the orders of whoever is logged in. A CDN keeps it. What is wrong?','''
GET /account
Cache-Control: public, max-age=600
''',['The next person may receive this page','The page will be slower for ten minutes','The page will never be updated again','The cookies will be deleted by the CDN'],'The address is the same for all, and "public" allows a shared copy to be kept, even though the content is personal. Use private, or no-store for sensitive pages, and check the rules of the CDN.'),
  Q('Which instruction allows the browser of the person to keep a page, but not a shared cache such as a CDN?',['Cache-Control: private','Cache-Control: public','Cache-Control: immutable','Cache-Control: s-maxage=60'],'private is meant for the content of one person. Some CDN rules can force the storage anyway: test with two accounts. s-maxage speaks to shared caches, the opposite of what we want.'))
q(TX('Lea lost her admin role at 14:05. The server trusts this token without looking anything up. Until when can she act as admin?','''
token issued     14:00
token expires    15:00
role in token    admin
''',['15:00','14:05','14:00','Her next login'],'The server reads the role in the token, which has not changed. For serious actions, look up the current role. Otherwise, shorten the token and write down the accepted delay.'),
  Q('Tokens live for 10 minutes and contain the role. Which action deserves a fresh look in the database anyway?',['Deleting the account of a customer','Displaying the help page of the site','Changing the language of the display','Reading a public list of the products'],'Ten minutes of old rights are acceptable for reading a page, not for an act that cannot be undone. The cost of one more read is negligible here.'))
q(Q('Tom leaves. His account is closed on the same evening. A month later, a script reads the orders with his identity. What was forgotten?',['The API key that he had created','The password that he had chosen','The color theme of his old account','The name of Tom in the directory'],'A key often lives apart from the account. Sessions, keys, links, automatic exports: the list must exist before the departure.'),
  Q('How do you check that a departure has been well handled?',['Try the old session and the old keys','Ask the person if they can still enter','Look whether their desk has been emptied','Wait a month and read the bill of the site'],'Each one must be refused. It is also a good test for the procedure: what still works was missing from the list.'))
q(Q('An employee searches "merger" in the internal documents. The answer: "0 results, 2 documents hidden". What has just leaked?',['That documents about a merger do exist','The content of the two hidden documents','The names of the people who wrote them','Nothing: neither of the two can be opened'],'The number is enough to understand. The total must be computed on what the person may see: "0 results", without any more detail.'),
  J('Bob may only see project 1. What should worry you in what this prints?','''
const docs = [
  { project: 1, t: "menu" },
  { project: 2, t: "merger" }]
const mine = docs.filter(
  d => d.project === 1)
console.log(mine.length
  + " of " + docs.length)
''',['The total counts what he cannot see','The filter lets through the project 2','The title of the merger is displayed','The menu ought not to be in the list'],'It prints "1 of 2". Repeated with well chosen searches, this total lets him guess titles. Count after the filter.',want='1 of 2'))
q(J('Ana is a member of project 7 only. What does this code print?','''
const member = { ana: [7] }
const files = {
  42: { project: 9, name: "plan" } }
function open(who, project, id) {
  if (!member[who].includes(project))
    return "refused"
  return files[id].name
}
console.log(open("ana", 7, 42))
''',['plan','refused','undefined','An error on 42'],'Project 7 is checked, but file 42 belongs to project 9. Compare the project of the file with the one in the address.'),
  Q('The address is /orders/15/lines/903. The server has checked that order 15 is mine. What else must it check?',['That line 903 belongs to order 15','That line 903 has been paid already','That order 15 has at least one line','That the number 903 is not too large'],'Otherwise I put my order in the address, and the line of someone else behind. Search for "line 903 of order 15", in a single query.'))
q(Q('The rule "who may refund" is written in 40 places. One of them differs. What do you propose?',['One function, called by the 40 places','A document which describes the 40 places','A check of the 40 places every six months','A forty-first place that watches the rest'],'The difference is a flaw that nobody chose. With one function, the rule is changed, read and tested in one place.'),
  J('The rule is unknown for this action. What does this function print?','''
const rules = {
  read: u => true,
  refund: u => u.role === "admin" }
const can = (u, action) =>
  rules[action]?.(u) ?? false
console.log(
  can({ role: "admin" }, "delete"))
''',['false','true','undefined','An error on delete'],'Nobody has written a rule for delete, so the answer is no, even for an admin. A forgotten rule becomes a visible refusal, rather than a silent opening.'))
q(TX('Which box of this table will nobody think of trying by hand?','''
          read   edit   delete
stranger  no     no     no
customer  own    own    no
support   all    no     no
admin     all    all    all
''',['Support trying to delete','Admin trying to delete','Customer reading their own','Admin reading everything'],'We try what must work. The refusals are not seen until they are missing. Put each "no" of the table into an automatic test.'),
  Q('Who should fill in the table "who can do what"?',['Those who know the work, with the developers','The developers alone, as they write the code','The tool, from the code that already exists','The first customer who asks for an access'],'"May support see the address?" is a question of work and of law, not of code. Taking the table from the code would confirm the mistakes that are already in it.'))
q(Q('You test alone, with an admin account. Everything works. Which flaw have you no chance of seeing?',['A person reads the data of another','A button that is not in the right place','A page that takes ten seconds to open','A word that is badly spelled in the menu'],'An admin sees everything, and rightly so. You need two ordinary accounts, from two companies, and a visit without login.'),
  TX('Bob replays the requests of Ana. Which line reveals a flaw?','''
request of Ana         Bob gets
GET /me                200, his page
GET /invoices/1042     404
GET /invoices/1042/pdf 200, same file
POST /invoices/1042    404
''',['The PDF: he receives the file of Ana','/me: he should have received a 404','The first 404: it should be a 403','The POST: it ought to answer 200'],'The page is protected, its PDF is not. /me depends on whoever asks, so his own page is normal. This is why each address is replayed, even the "secondary" ones.'))
q(Q('Support can open the site "as the customer". Which trace is indispensable?',['The real employee, the customer, the reason','The name of the customer, and nothing else','The browser used by the customer that day','The number of customers seen in the month'],'Without the true author, the actions seem to come from the customer, who will be accused wrongly. The reason allows a review of accesses without a request.'),
  Q('Support acts "as the customer" to understand a display problem. Which right do you withdraw from this mode first?',['Changing the password or the payment','Seeing the page which causes the problem','Leaving the mode when the work is over','Reading the error message on the screen'],'Reading is enough to understand. Changes that give control or cost money stay in the hands of the customer.'))
q(Q('The page of invoices requires a login. The PDF is at an address of a storage open to all. Who can read it?',['Anyone who has or guesses the address','Only the people who are logged in to the site','Only the customer to whom it was addressed','Nobody, as long as the page is not displayed'],'The storage does not know your login. Close it, then deliver the file after your own check, or by a signed address of short duration.'),
  Q('After a check, the server gives a signed address valid for 5 minutes. The customer sends it to a friend at once. What happens?',['The friend can open the file for 5 minutes','The friend is refused: it is not their login','The friend is refused, as the address is signed','The friend can open the file for as long as wanted'],'With an ordinary signed address, whoever has it can use it until expiry. The signature prevents changing the address, not sharing it. For very sensitive files, go through your own server.'))
q(Q('A chat checks the login when the live connection opens. Tom is removed from the team at 10:00, and his connection stays open. What must be planned?',['Closing or checking it when the right changes','A message asking Tom to close his browser','A longer connection, so as to check it less','A check of the connection on the next morning'],'Without that, he receives everything until he disconnects. The change of right must reach the live server, or the rights must be checked again regularly.'),
  J('The server receives requests to follow a room. What does this code print?','''
const teams = { bob: ["red"] }
const follow = (who, room) =>
  teams[who]?.includes(room)
    ? "ok" : "refused"
console.log(
  follow("bob", "red"),
  follow("bob", "blue"))
''',['ok refused','ok ok','refused refused','refused ok'],'Being connected is not enough: each room asks for its own right. Without this line, it would be enough to guess the name of a room.'))
q(J('The print service has access to all files. What does this code print?','''
const files = {
  "pay.csv": { owner: "hr" } }
const rights = { print: "all" }
function print(asker, file) {
  if (rights.print === "all")
    return "printed " + file
  return "refused"
}
console.log(print("bob", "pay.csv"))
''',['printed pay.csv','refused','printed for bob','undefined'],'The service checks its own rights, never those of bob. It must verify that asker may read the file, or act with an identity limited to his rights.'),
  Q('An AI assistant reads the documents of the company with an admin account, for all employees. Which trap is it?',['It lends its wide rights to whoever asks','It learns the documents of the others too fast','It cannot read the documents of the company','It is slower than a search made by a person'],'A trainee asks a question, the assistant reads what the trainee could not. Search with the rights of the person who asks, not with those of the assistant.'))
q(J('Two requests arrive together to change a signed quote. What does this code print?','''
const quote = { state: "draft",
  price: 100 }
const mayEdit =
  quote.state === "draft"
quote.state = "signed"
if (mayEdit) quote.price = 1
console.log(quote.state,
  quote.price)
''',['signed 1','signed 100','draft 1','draft 100'],'The check was true, then the state changed before the writing. Put the condition in the writing itself: change the price where the state is still draft.'),
  Q('A buyer may cancel an order until it is sent. Where do you check the state?',['In the same operation that cancels it','When displaying the "cancel" button','In the email that confirms the order','Once an hour, in a separate task'],'Between the display and the click, the parcel may have left. The button helps the person; the condition in the operation protects the rule.'))
q(Q('A site calls its database directly from the browser, protected by rules per row. The team puts the "service" key, which ignores these rules, in the page. What happens?',['Any visitor can read all of the rows','The rules per row go on protecting it','Only the logged-in people read the rows','The page refuses to open with this key'],'This key is made for the server, and bypasses the rules. Withdraw it, replace it, then look at what was read. The public key is the only one intended for the browser.'),
  Q('In PostgreSQL, you test the rules per row with the account that owns the table. Everything is visible. What can explain it?',['The owner is not subject to them by default','The rules only apply to tables without rows','The rules only begin to work the next day','The rules only apply to deletions of rows'],'The documentation says so: the owner normally escapes, unless the rules are forced on the table. The most powerful accounts escape in any case. Test with the account of the application.'))

case('The invoice of somebody else',
 JC('A customer reports that by changing the number in the address, they saw the invoice of a stranger. The code:','''
function invoice(session, id) {
  if (!session.user)
    return "please log in"
  return db[id].total
}
const db = { 7: {
  owner: "ana", total: 90 } }
console.log(
  invoice({ user: "bob" }, 7))
''',[
  S('What does this code print?',['90','please log in','undefined','ana'],'Bob is logged in, and that is all that is asked of him. The owner is in the data, but nobody reads it.'),
  S('Which correction do you choose?',['Search the invoice by number and owner','Replace the numbers by long random ones','Hide the number in the address of the page','Ask for the password before each invoice'],'The check bears on this object and this person. Long identifiers make guessing harder, but a copied address would still open.'),
  S('What do you look for next?',['The same omission elsewhere, then the logs','The name of the customer who reported it','A tool that makes the numbers disappear','The developer who wrote these five lines'],'PDF, export, cancellation: the same pattern is often repeated. The logs tell which invoices were read by others, thus whether people must be warned.')],
 'Logged in does not mean allowed.'),
 JC('A correction was made in haste. It is reviewed before being put online:','''
function invoice(session, q) {
  const inv = db[q.id]
  if (inv.owner !== q.user)
    return "refused"
  return inv.total
}
const db = { 7: {
  owner: "ana", total: 90 } }
console.log(invoice(
  { user: "bob" },
  { id: 7, user: "ana" }))
''',[
  S('Bob sends id 7 and user "ana". What does it print?',['90','refused','undefined','bob'],'The code compares the owner with what the request claims. Bob only has to write the name of Ana.'),
  S('What should be compared?',['The owner, and the user of the session','The owner, and the number of the invoice','The user sent, and the user of the session','The total, and the amount that was paid'],'The session is kept by the server. If the user sent is of no use, stop reading it: what is ignored cannot deceive anybody.'),
  S('Which test would have caught it?',['Bob asks, writing the name of Ana: refused','Ana asks for her own invoice: accepted','Nobody is logged in: the login is shown','Bob asks for an invoice that is his own'],'The test must send the parameters that an attacker would write, not those of the page. The three other tests pass with the faulty code.')],
 'The identity comes from the session, never from the request.'))
js('facture A',X[-1]['code']['src'],'90');js('facture B',X[-1]['variants'][0]['code']['src'],'90')

case('One tool, two hundred companies',
 TC('An online tool serves 200 companies in the same database. An incident last night:','''
22:10  new page "statistics" online
22:40  a customer sees sales figures
       that are not theirs
query  sum of sales by month
       (no company in the condition)
''',[
  S('What happened?',['The figures add up all the companies','An attacker has copied the database','Two customers use the same password','The statistics are one month late'],'The condition on the company was forgotten on a new query. Nothing here points to an attack: the page simply added everything up.'),
  S('What do you do first, at 22:45?',['Withdraw the page, then see who saw it','Correct the query, and say nothing at all','Wait for a second customer to report it','Close the access of the 200 companies'],'The page is new, withdrawing it costs little. The logs then tell which companies were exposed, and to whom.'),
  S('Which change prevents the next omission?',['The database itself filters by company','A message reminds the team to be careful','The page of statistics is written again','Each company receives a longer password'],'Rules per row, or a layer that refuses any query without a company: the omission gives zero rows, not all of them. Attention alone does not last for 200 pages.')],
 'With shared tables, a single forgotten condition is enough.'),
 TC('An online tool serves many companies. A customer writes: "I saw the logo of another company for a moment." The facts:','''
logo address   /logo
answer         Cache-Control: public
CDN            keeps /logo 1 hour
query          filters by company: yes
''',[
  S('Where does the mix-up come from?',['The CDN gives one logo to everybody','The query has forgotten the company','The customer has two companies open','The browser has invented another logo'],'The query is right, but the address is the same for all. The first company to ask fills the cache for an hour.'),
  S('Is it serious?',['Little here, but look for the same elsewhere','Not at all: a logo is always a public thing','Very: all the invoices have certainly leaked','Nobody can say, as a logo is only an image'],'A logo may already reveal who your customers are. Above all, if /account or /export follow the same rule, the data is mixed too.'),
  S('Which correction do you choose for the logo?',['An address per company, such as /logo/acme','A duration of 5 minutes in place of an hour','A larger CDN, with room for all the logos','An automatic reload of the page by itself'],'Each content has its own address, so the cache can no longer be mistaken. Shortening the duration makes the fault rarer, thus harder to find. If the names are secret, use an identifier.')],
 'The filter can be right and the answer still go to the wrong person.'))

case('Can Tom still get in?',
 TC('Tom, a salesman, left on Friday at 18:00, on bad terms. On Monday, you find:','''
account Tom        closed Fri 18:05
sessions           valid 30 days
API key "tom-crm"  last use Sun 23:10
link "price list"  open, no expiry
shared mailbox     password unchanged
''',[
  S('Which line is the most urgent?',['The key: it was used on Sunday evening','The link: price lists are very precious','The account: it was closed five minutes late','The mailbox: he may read some messages'],'It is not a possibility but a fact: something used his key after he left. It may be a forgotten script, or Tom. Withdraw the key, then look at what it read.'),
  S('The account is closed. Do the sessions still count?',['Yes, unless they are cancelled as well','No: a closed account closes everything','No: sessions end when the browser closes','Yes, but only during the first hour or so'],'It depends on your code: if the session is not linked to the state of the account, it lives for 30 days. Check with a test account, do not guess.'),
  S('What do you change for the next departure?',['A list of accesses, held from day one','A farewell on better terms than this one','A closing of accounts on Friday at noon','A rule that forbids all the API keys'],'Whoever gives an access writes it down. On the last day, you go through the list, including shared passwords, which are to be changed.')],
 'An account is one door among several.'),
 TC('Ines changes team: from accounting to marketing. Two months later, you find:','''
role               marketing
old group          accounting: yes
access to salaries yes
exports since then 0
''',[
  S('What is the problem?',['Her old rights were never withdrawn','She has surely copied all the salaries','She should not have changed teams at all','Her new role is not powerful enough yet'],'Rights are added at each change and rarely removed. After ten years, some people can do everything. Nothing here says that Ines did anything wrong.'),
  S('There was no export. What do you conclude?',['No export: reading remains to be checked','Nothing was read, so the case is closed','The logs are wrong, as she had the right','Somebody has deleted the list of exports'],'The table counts exports, not consultations. To know more, look at the logs of access, if they exist.'),
  S('What prevents these accumulations?',['Regular review by those who own the data','Longer passwords for whoever changes team','A ban on changing teams more than once','A role "everything", simpler to manage'],'Every quarter, the head of accounting looks at who has access and removes the rest. A change of team should also remove the old rights by default.')],
 'We think of giving rights, much less often of taking them back.'))

case('The link sent to the customer',
 TC('An architect shares plans with customers by link. The settings:','''
address     /share/18 , /share/19
expiry      none
login       none
content     plans, address, quote
''',[
  S('What is the most serious?',['The next number opens someone else\'s plans','The quote ought to be in a separate message','The plans may be too heavy for a telephone','The customer may lose the message received'],'18, 19, 20: it is enough to count. All the customers are exposed, without anyone having forwarded anything.'),
  S('You replace the number by a long random one. What remains?',['A forwarded link still opens for ever','Nothing remains: the problem is solved','A robot will find it in a few minutes','The customer can no longer open the link'],'Guessing is no longer realistic. Copying is: messages, histories, shared computers. Hence the expiry and the cancellation.'),
  S('Which settings do you propose?',['Expiry, cancel button, list of links','A link per page, all without an expiry','A text asking not to forward the link','A shorter address, easier to dictate'],'The architect sees what is open and closes it at the end of the work. For a sensitive project, add a login or a code sent to the customer.')],
 'A link is a key: count them, date them, take them back.'),
 TC('A site for parents shares photos of a school trip by link. The settings:','''
address     /album/ + 32 random chars
expiry      15 days
login       none
found by    a search engine (3 albums)
''',[
  S('How did the search engine most probably find a random address?',['Someone published the link on a page','The engine tried all the combinations','The engine reads the emails of parents','32 characters are too few for security'],'A public message or a page that lists links is enough. The robot follows links, it does not guess 32 characters.'),
  S('What do you do at once?',['Cancel the links, and create new ones','Ask the parents to delete their messages','Wait 15 days, until the links have expired','Add ten characters to the next addresses'],'Cancelling acts now, for everybody. Then ask the engine to remove the results: a removed page can remain visible for a while.'),
  S('These are photos of children. What do you change afterwards?',['A login for the parents of the class','A reminder at the bottom of each page','Links of 64 characters, valid for a day','Smaller photos, so as to see less of them'],'The link alone does not say who is looking. For children, access is tied to known people. A "noindex" instruction also helps, but protects nothing by itself.')],
 'A random address resists guessing, not publication.'))

case('Test the refusals',
 TC('A new function: a manager approves the expenses of their team. The tests written:','''
1  manager approves own team     200
2  employee sees own expenses    200
3  manager sees the total        200
all green
''',[
  S('What do these three tests prove?',['That what is allowed works well','That nobody can go beyond a right','That the manager is a serious person','That the expenses are all justified'],'Not one of them expects a refusal. A code that says yes to everybody would pass all three.'),
  S('Which test do you add first?',['A manager approves for another team: no','A manager approves two expenses in a row','An employee sees a list without expenses','A manager approves with another browser'],'It is the center of the rule: "their team". Then: an employee approves, a stranger tries, a former manager tries.'),
  S('And a case that is easily forgotten?',['The manager approves their own expense','The manager approves in the late evening','The employee has a very long first name','The total shows two figures after the dot'],'They are a manager, and a member of the team. The code will say yes if nobody has said no. It is a question for the company, to be asked before coding.')],
 'A rule is worth what its refusals are worth.'),
 TC('A manager approves the expenses of their team. A colleague proposes this table of tests. One line is red:','''
who               action    want  got
employee          approve   403   403
other manager     approve   403   403
former manager    approve   403   200
stranger          approve   401   401
''',[
  S('What does the red line reveal?',['The old right survives the change of post','The test is badly written, 200 is correct','The stranger has taken a manager\'s place','The employee has the rights of a manager'],'The person was a manager and is not any more. Their right is probably copied somewhere: in the token, in a cache, in a second table.'),
  S('Where do you look first?',['Where the role is read when approving','In the page that displays the button','In the list of expenses already paid','In the text of the message of refusal'],'If it comes from the token, wait for the expiry and test again: the answer will confirm it. For approving money, read the current role in the database.'),
  S('Why does the stranger get 401 and not 403?',['They have not proved who they are yet','They are more dangerous than the others','They have tried too many times in a row','They asked for a page that does not exist'],'401: identify yourself. 403: I know who you are, and it is no. The table distinguishes the two, which helps to understand a failure.')],
 'The best tests of rights are those that expect a no.'))

case('Who really read the file?',
 TC('An internal search service reads all the documents, then displays the results. A trainee found the list of salaries. The facts:','''
rights of the service  all documents
rights of trainee     "general" folder
filter on results      none
document "salaries"    folder "HR"
''',[
  S('Who opened the document, from the point of view of HR?',['The service, which has every right','The trainee, who has bypassed a lock','Nobody: a search opens no document','HR itself, by classifying it badly'],'For the folder, everything is normal: an authorized account reads. The real person has disappeared on the way.'),
  S('Which correction do you choose?',['Filter with the rights of whoever searches','Remove the word "salaries" from the index','Forbid trainees to use the search service','Give the service the rights of the trainee'],'The service keeps its wide access to build the index, but each answer is limited to what the person may open. The extracts and the totals too.'),
  S('Rights change every day. When do you check?',['At the time of the search, for each result','When the service is installed, one time','When the document is created by its author','Once a year, during the general review'],'An index built last night knows the rights of last night. The final check, on the few results displayed, uses the current rights.')],
 'A powerful service must remember for whom it works.'),
 TC('An AI assistant answers questions about the company. It reads the documents with this setting:','''
search    with the rights of the asker
memory    answers kept 24 h, shared
          between all employees
question  "how much does Ines earn?"
asked by  HR at 9:00, trainee at 9:20
''',[
  S('What does the trainee receive at 9:20?',['Perhaps the answer prepared for HR','A refusal, as the search is well limited','An invented answer, with a random figure','A message saying that HR asked the same'],'The search respects the rights, the memory does not. The same question brings back the stored answer.'),
  S('Which correction do you choose?',['Keep the answers apart for each person','Keep the answers for 1 h rather than 24','Forbid questions which contain a name','Ask the assistant to be more discreet'],'Or share only between people with exactly the same rights, which is hard to keep true. An instruction given to the assistant is not a check.'),
  S('How do you test it?',['HR asks, then the trainee: compare','The trainee asks alone, in the morning','HR asks two times in a row, at 24 h','An admin asks, and reads the answer'],'The fault only appears with two people, in the right order. It is the test with two accounts, applied to an assistant.')],
 'A cache placed after the check can undo the check.'))
if __name__=='__main__':
    fin('sec-access-1','Access rights in depth','Expert level: rights per object and per field, separate customers, exports, night tasks, sharing links, caches, departures and tests that expect a refusal')
