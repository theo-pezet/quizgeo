# Sources : AWS Best Practices for DDoS Resiliency ; Cloudflare Authenticated Origin Pulls ; rapports DDoS Cloudflare S1 et T3 2026 ;
# Google Cloud Budgets (« ne plafonne pas la dépense ») ; CISA #StopRansomware Guide ; CA/Browser Forum SC-081v3 (200 jours depuis le
# 15 mars 2026, 100 au 15 mars 2027, 47 au 15 mars 2029) ; RFC 9111 (caches). Cas inventés.
from seclib import *

card('which-floor-is-full','Which floor is full?','A flood can fill the line with data, use up the connections of a machine, or ask for pages which are heavy to compute. The first is stopped upstream, at the host or the shield. The last looks like ordinary visits, and is dealt with near the application. Find the floor before choosing the remedy.','Line at 5%, processor at 100%: it is not the line.','Saturation of the network, the connections or the application: three different remedies.')
card('door-behind-the-shield','Door behind the shield','A shield in front of the site is useless if the server also answers anyone who knows its own address. This address leaks: old DNS records, emails sent by the server, a forgotten subdomain. Refuse any visit that does not come through the shield, and change the address if it was known before.','The site is protected, http://203.0.113.9 answers too.','A server that can be reached directly, without going through its protection.')
card('shield-shared-with-others','Shield shared with others','Accepting only the addresses of your protection service is a good start. But all its customers share them: an attacker can open an account there and aim at your server. Add a proof specific to you: a certificate, or a tunnel that your server opens itself, with no door open to the outside.','Allowed address, but another customer: refused without proof.','The addresses of a protection service do not prove that the visit comes from your own account.')
card('cheap-for-them-dear-for-you','Cheap for them, dear for you','A search without a filter, a PDF, a page that is never in the cache: one line for the visitor, two seconds of calculation for you. Fifty visitors a second can bring down a site which holds 10,000 on its home page. Look for these pages, limit them separately, and prepare their answer.','/search?q=a costs 400 times the home page.','A page that a tiny request obliges the server to compute at length.')
card('page-kept-for-the-wrong-one','Page kept for the wrong one','A shared cache gives the next visitor what it kept for the previous one. If it keeps the page "My account", everyone sees that of Ana. Mark personal answers "no-store" or "private", decide by a rule of the server and not by the end of the address, and test with two accounts.','Bob opens /account and reads the address of Ana.','A personal answer stored by a shared cache, then given to somebody else.')
card('right-that-gives-rights','Right that gives rights','In a cloud, some modest-looking rights can open everything: attaching a role to a machine, changing a policy, creating a key for somebody else. Whoever has them can give themselves the rest. Look for these rights first, reserve them for a few people, and set a ceiling that they cannot exceed.','"Only" allowed to start machines, with the role of their choice.','A permission that allows its holder to obtain many others.')
card('unused-for-90-days','Unused for 90 days','A right that nobody uses serves only the thief. The records of the cloud show much of what each account does: remove the rest, in stages, beginning by observing what would be refused. Beware of rare jobs: the restoration, the annual closing, the emergency. Ask before cutting.','412 rights given, 9 used in three months.','Reducing permissions to what the records show, without forgetting rare tasks.')
card('walls-between-accounts','Walls between accounts','If everything lives in the same cloud account, a stolen key of a test may reach the shop, and its backups. Separate production, tests and backups in different accounts, with different administrators. A mistake or a theft then meets a wall, and the bill says who spends what.','Key of the test stolen: nothing of production is visible.','Separating environments so that an intrusion in one does not open the others.')
card('copy-left-in-public','Copy left in public','The database is well closed, and a copy of its disk, made to help a colleague, is shared with the whole world. Copies, images of machines and exports have their own sharing settings. List them, forbid public sharing for the whole account, and give each copy an owner and an end date.','Database: private. Snapshot of 3 May: public.','A duplicate whose rights are wider than those of the original.')
card('alert-is-not-a-cap','Alert is not a cap','A budget alert sends a message; at most clouds, it does not stop anything, and the figures arrive late. Between the message and your waking up, the expense continues. For what can run away, set real limits: number of machines, calls per day, automatic stop of what is not vital.','Alert at 100 euros at 2 am. Bill at 9 am: 2,300.','A notice of expenditure warns, but does not prevent the expense from continuing.')
card('machines-nobody-ordered','Machines nobody ordered','Forty powerful machines in a region where you have nothing: somebody is computing at your expense with a stolen key. The bill is often the first alarm. Cut the key before the machines, otherwise they come back, look in all the regions, and search for what else the key created.','Region never used, 40 machines, since Saturday.','Resources started by a thief to calculate at the expense of the victim.')
card('name-worth-more','The name is worth more','Whoever controls your domain name receives your emails, obtains certificates for your site, and moves your visitors elsewhere, without touching your servers. Protect the account at the seller of names better than all the rest: second factor resistant to copying, transfer lock, several people warned, automatic renewal.','Site intact, but the name leads to another server.','Control of the domain gives control of the site, the emails and the certificates.')
card('dates-that-cut','Dates that cut','A certificate, a domain name, a key, a card that pays the hosting: each has an end date, and the site stops that day without any attacker. Public certificates now last 200 days at most, 100 in March 2027, 47 in March 2029. Renew by machine, and watch the date from outside.','Renewal failed in silence for 30 days: site refused on Sunday.','A breakdown caused by an expiry that nobody was watching.')
card('backup-they-delete-first','Backup they delete first','Before encrypting, attackers look for the copies, with the rights of the administrator that they have stolen. A copy reachable with the same account disappears with the rest. One at least must be out of reach: another account, another password, no deletion possible before a date.','Admin stolen: site and backups erased in one night.','Copies must resist even whoever has the rights of the administrator.')
card('copy-with-the-intruder','Copy with the intruder','The intruder entered on 2 March, and was seen on the 20th. The copy of the 19th restores the site, and them with it. Look for the date of entry, rebuild the programs from a healthy source, bring back only the data, and check it. Keeping copies over a long period leaves a choice.','Backup of the 19th: contains the hidden file of the 2nd.','Restoring a backup made after the entry also restores the hidden access.')
card('restore-by-the-clock','Restore by the clock','"We have backups" is an assumption until the day you try. Restore for real, in an empty place, with the notes alone, and time it: opening the copy, finding its key, starting everything, checking the orders. The key of the encrypted copy must not be only on the server that has burnt.','Planned: 2 hours. Tried: 11, of which 6 to find the key.','A complete rehearsal, timed, to know whether and when we really come back.')
card('hidden-common-point','Hidden common point','Two servers, two cities, and the same DNS, the same login service, the same payment card. When the common point falls, both stop. Follow what each one needs in order to start, down to the tools you use to repair. The page that informs customers must live elsewhere.','Both sites up, nobody can log in.','A dependency shared by elements that were believed to be independent.')
card('retry-storm','Retry storm','The service slows down, and each app tries again at once, three times: the load is multiplied by four at the worst moment, and a small breakdown becomes a big one. Wait longer after each failure, with a share of chance so that everyone does not come back together, and give up after a few tries.','1,000 requests a second become 4,000.','Repeated attempts that multiply the load of a service in difficulty.')
card('lose-a-little','Lose a little','When strength is lacking, give up what is secondary to save the essential: no more recommendations, an approximate stock, a queue, but one can still pay. Decide the order calmly, with a switch for each function, and try them. Security is not one of the things that are switched off.','Reviews hidden, search simplified, payment intact.','Deliberately cutting secondary functions in order to keep the essential ones.')
card('attack-breakdown-or-success','Attack, breakdown or success?','Traffic multiplied by thirty: a flood, a television report, or a loop in your own app? Look at what they do: people arrive from an article, read several pages, buy. Robots repeat one address. A loop comes from your version of yesterday. Blocking everything would drive away the customers of the year.','30 times more visits, and 25 times more orders: a success.','Reading the behaviour of the traffic before deciding whether to block it.')

q(TX('The site no longer answers. Where is the problem?','''
line         4% used
connections  normal
processor    100%
time spent   /search?q=a   96%
''',['At the application: searches are too heavy','At the network: the line is full of data','At the DNS: the name is no longer found','At the certificate: its date has gone by'],'The line is almost empty. A few heavy requests occupy the processor. Limit and prepare the search, a bigger line would change nothing.'),
  Q('Your line to the Internet is 1 Gbps. A flood of 40 Gbps arrives. Which rule on your own server can stop it?',['None: the line is full before the server','The one that refuses the known addresses','The one that limits the visits per minute','The one that asks for a password at once'],'The sorting has to take place upstream, where there is room: at the host or at a protection service. On the server, it is already too late.'))
q(TX('What did the shield forget?','''
https://shop.example    shield: ok
http://203.0.113.9      the shop, too
203.0.113.9  found in a DNS record
             of 2024
''',['The server also answers without it','The name of the shop is too short','The DNS of 2024 has been deleted','The shop needs a second shield'],'The attacker aims at the address, and the shield sees nothing. Accept only what comes through it, then change this address, which is already known.'),
  Q('You put a shield in front of a server whose address has been public for years. What do you also do?',['Change the address, and close direct access','Nothing: the shield hides the past addresses','Publish the new address, to be transparent','Remove HTTPS between shield and server'],'The histories of the DNS keep the old addresses. Closing direct access is the essential; the new address avoids the floods aimed at the old one.'))
q(Q('Your server accepts only the addresses of your protection service, shared by all its customers. What can an attacker still do?',['Go through their own account at this service','Nothing at all: the addresses are the right ones','Guess the password of the protection service','Read the traffic of all the other customers'],'Their visit comes from an allowed address, with their own settings, which protect nothing. A certificate specific to your account, or an outgoing tunnel, closes this path.'),
  Q('With a tunnel, the server itself opens the connection to the protection service. What does this change?',['No door needs to be open to the Internet','The server no longer needs to be updated','Visitors no longer need a secure address','The site can no longer be slowed by floods'],'There is nothing to aim at from outside. The faults of the application remain, and the shield still has to sort the visits.'))
q(J('One server computes for 2 seconds in all. How many requests of each kind does it take to occupy it?','''
const budget = 2000   // ms
const home = 1
const search = 400
console.log(budget / home,
  budget / search)
''',['2000 5','5 2000','400 1','2 800'],'Five searches weigh as much as two thousand home pages. A single limit "requests per minute" does not see the difference: limit the search separately.'),
  Q('A PDF report, the same for everybody, takes 8 seconds of calculation, and changes once a day. What is the best protection?',['Make it once, then serve the ready copy','Limit it to a thousand requests a minute','Ask each visitor to wait for 8 seconds','Move the link to the bottom of the page'],'What is prepared costs almost nothing any more, whatever the number of visits. The limit remains useful for what cannot be prepared.'))
q(TX('Two people, a shared cache. What happened?','''
10:00  Ana  /account  computed
       cache: kept for 10 minutes
10:03  Bob  /account  from the cache
''',['Bob received the page of Ana','Bob received an empty page','Ana was logged out by Bob','The cache refused the visit of Bob'],'The cache knows the address, not the person. Personal answers must carry no-store (or private), and the rule must be set by the server.'),
  Q('Your shared cache keeps everything that ends with ".css". The server answers /account/x.css with the page "My account". What is the danger?',['The personal page is kept, then given to all','The page is displayed without its usual colors','The style file is downloaded two times over','The visitor has to log in again on each page'],'An attacker sends this link to Ana, then opens it. Keep according to what the server declares, and refuse the addresses that do not exist.'))
q(TX('Which of these rights opens everything?','''
A  read the statistics
B  start a machine
C  start a machine and give it
   any role, "administrator" too
D  read the list of machines
''',['C: one gives oneself the admin role','B: a machine costs money each hour','A: statistics reveal the visitors','D: the list helps to attack a machine'],'The machine receives the admin role, and whoever controls the machine uses it. The right to pass on a role must be limited to a list of roles.'),
  Q('Tom may not read the data, but he can change all the access policies, his own included. What do you think of it?',['He can give himself the data whenever he likes','It is a good separation, nothing more is needed','He cannot, as the policy does not mention him','It is dangerous only if he forgets his password'],'Whoever writes the rules grants themselves what they want. Set a ceiling imposed from above, and an alert on any change of policy.'))
q(Q('An account uses 9 of its 412 rights in three months. Before removing the 403 others, what do you check?',['The rare tasks: closing, restoring, emergency','That the 403 have a name which is easy to read','That the account has at least one administrator','That the 9 rights are used every single day'],'Three months do not show a yearly task. Cut in stages, look at the refusals, and know how to give a right back quickly.'),
  TX('What do you remove first?','''
account     right         last use
site        read orders   today
site        delete base   never
restore     write base    11 months
''',['"delete base" for the site','"write base" for the restoration','"read orders" for the site','Nothing: each one has a reason'],'The site has never needed to delete the database: only a thief would. The restoration is rare by nature: keep it, protected and tried.'))
q(Q('Tests and production are in the same cloud account. The key of a trainee, meant for the tests, is stolen. Once it is cut, what is the best lasting correction?',['Two accounts, with a wall between them','A longer key for each of the trainees','A color by environment in the console','A rule that forbids testing on Fridays'],'In one account, a badly written right crosses over from one to the other. With two, it takes an explicit permission to pass.'),
  Q('Why put the backups in a separate account, with other administrators?',['A stolen admin account does not reach them','They are read more quickly from another one','The law forbids having them in the same one','They then take up much less room on the disk'],'Whoever takes the shop does not take its copies. The same wall also protects against a wrong command by an honest person.'))
q(TX('Who can read the customers?','''
database "shop"       private
snapshot 3 May        public
export customers.csv  link, no end
''',['Everybody: the snapshot is public','Nobody, since the database is private','Only the administrators of the shop','Only those who know the password of it'],'Each copy has its own settings. The snapshot can be found by robots which look for them, and the file opens for anyone who has the link. Close both, then look for who has already copied.'),
  Q('How do you prevent somebody from making a copy public by mistake?',['A ban set for the whole cloud account','A reminder at each meeting of the team','A name that begins with "private" on it','A check of the copies, once every year'],'The ban makes the error refused at the time, for everybody. The regular check completes it, for what existed before.'))
q(Q('A budget alert is set at 100 euros. At 2 am, a loop begins to spend. What does the alert do by itself, at most clouds?',['It sends a message, and spending goes on','It stops all the machines at 100 euros','It refuses the invoice beyond 100 euros','It limits the spending to 100 euros a day'],'Google Cloud, for example, writes that a budget does not automatically cap the use. Some services offer a separate cap: check what it stops, and what it leaves running.'),
  J('The bill grows by 330 euros an hour from 2 am. The alert is read at 9. How much has gone?','''
const perHour = 330
let total = 0
for (let h = 2; h < 9; h++)
  total += perHour
console.log(total)
''',['2310','330','100','2970'],'Seven hours, from 2 to 9. A limit set in advance could have stopped it much sooner, without waking anybody up.'))
q(TX('This morning, on the bill. What do you do first?','''
region    machines  since
Paris            3  2023
Sydney          40  Saturday
key used  "ci-old"
ordered by the team: no
''',['Cut the key "ci-old", then the machines','Cut the 40 machines, and look at the key later','Ask Sydney whether it is one of their projects','Wait for the end of the month to compare'],'As long as the key works, the machines can be restarted. Note what they were for the enquiry, and look for what else this key has created.'),
  Q('The 40 machines of a thief are deleted, the stolen key is cut. What do you still look for?',['The accounts and keys that it had created','The name of the person who had stolen it','The reason why Sydney had been chosen','The real price of a machine in Sydney'],'A thief prepares a second entrance: a user, a key, a task that starts again. The records of the cloud help to find what "ci-old" did, even if some do not note everything.'))
q(Q('An attacker takes over your account at the seller of domain names. Your servers are intact. What can they do?',['Move the visitors and emails to their home','Nothing, since the servers are well closed','Read the database directly on the servers','Only change the price of the domain name'],'They change where the name leads, then can obtain a valid certificate for it. And by receiving your emails, they reset other passwords.'),
  Q('Which protection fits the account that manages the domain name?',['A security key, a lock, several contacts','The same password as the site, to find it','A shared account, with a code sent by SMS','An access reserved for the trainee on duty'],'The lock slows a transfer, the key resists fake pages, and several contacts see the warnings, even if one of them has left.'))
q(Q('Since 15 March 2026, how long may a public certificate for a website last at most?',['200 days','398 days','90 days','47 days'],'This rule of the CA/Browser Forum goes to 100 days on 15 March 2027, then to 47 days on 15 March 2029. Renewing by hand is becoming untenable.'),
  TX('On which day does somebody have to be warned?','''
certificate ends        30 June
automatic renewal       from 31 May
31 May to 9 June        failed
warning received        none
''',['From the first failures, in early June','On 30 June, as it is then really serious','On 1 July, when the visitors complain','Never, as the renewal is an automatic one'],'The machine tries early in order to leave time to repair. Watch the result: "fewer than 25 days left", measured on the site itself, from outside.'))
q(Q('Which of these copies resists an attacker who has the rights of the administrator of your cloud?',['One in another account, locked until a date','One in the same account, in a hidden folder','One on the same disk, under another name','One synchronized each minute with the site'],'The other three can be deleted with the stolen rights, or follow the destruction. The lock must apply to administrators too.'),
  Q('The files are synchronized in real time to a second cloud, which keeps no old versions. An attacker encrypts the originals. What about the second cloud?',['It receives the encrypted files in their turn','It keeps the good ones, as it is another one','It detects the attack, and stops by itself','It deletes the attacker from both the clouds'],'Synchronizing copies the damage too. A backup keeps previous versions, out of reach of the account that writes.'))
q(TX('Which copy for the programs of the site?','''
 2 March  the intruder enters
20 March  they are discovered
copies    1 March, 10, 19 March
''',['None after the 2nd: rebuild them clean','That of the 19th: it is the most recent','That of the 10th: it is halfway between','That of the 19th, without its log files'],'Copies of the 10th and 19th contain what the intruder hid. Reinstall the programs from the verified code, then bring back the recent data, after checking it.'),
  Q('You restore only the data of the 19th, on programs which are new. What must still be checked in it?',['Accounts, rights and texts added by the intruder','Nothing: data can never contain an access point','The size of the files, which must be the same','The language of the messages of the customers'],'An administrator account created on 5 March is a line in the database. Look for what appeared or changed since the entry.'))
q(Q('The encrypted backup is perfect. Its key was only on the server that has just burnt. What do you have?',['Nothing usable: the key burnt with it','A backup that is readable, but more slowly','A backup that the supplier can open for you','Half of the data, the other half is lost'],'Good encryption cannot be opened without its key. Keep it in another place, with a second person who knows how to find it.'),
  TX('A restoration was rehearsed. What do you correct first?','''
find the key       6 h
copy the data      2 h
start the site     1 h
check the orders   2 h
promised to the manager: 2 h
''',['The search for the key: more than half','The copy, by buying some faster disks','The start, by removing the last tests','The check, by no longer doing it at all'],'6 hours out of 11, and it costs a line in the notes. Then correct the promise: even with the key at hand, it takes about 5 hours.'))
ok(6+2+1+2,11)
q(TX('Two sites, two cities. What stops both?','''
          Paris      Oslo
server    own        own
database  own        own
login     service X  service X
''',['A breakdown of the service X','A power cut in the city of Paris','A fault on the database of Oslo','A fire at the building in Paris'],'The rest is separate. Ask yourself what we do without X: keep the open sessions, a second service, or accept it knowingly.'),
  Q('Where do you put the page that says "we have a breakdown"?',['At another supplier, under another name','On the same server, in a folder of its own','In the customer area, after having logged in','In the same cloud, in a different region'],'If the cloud, the login or your DNS falls, this page must still be readable. Another domain, elsewhere, managed with separate access.'))
q(J('A service refuses everything. Each app tries once, then 3 more times. How many requests arrive for 1,000 customers?','''
let received = 0
function call(retries) {
  received++
  if (retries > 0)
    call(retries - 1)
}
for (let i = 0; i < 1000; i++)
  call(3)
console.log(received)
''',['4000','3000','1000','1003'],'One try plus three: the load is multiplied by four, on a service which was already down. Space out, add chance, and stop after a few failures.'),
  J('The wait doubles after each failure. What does this code print?','''
const waits = []
for (let n = 0; n < 5; n++)
  waits.push(Math.min(2 ** n, 10))
console.log(waits.join())
''',['1,2,4,8,10','1,2,4,8,16','2,4,6,8,10','0,2,4,8,10'],'1, 2, 4, 8, then the ceiling of 10 instead of 16. Add a random part to each wait, so that all the apps do not come back in the same second.'))
q(Q('The shop is overloaded. Which function do you cut first?',['The recommendations at the bottom of pages','The check of the rights on the orders','The payment, which uses many resources','The recording of the logins and refusals'],'Nobody comes for the recommendations. Cutting the rights or the logs would open the door at the precise moment when somebody is perhaps pushing.'),
  Q('The service that checks the payments for fraud no longer answers. Which rule could have been decided calmly?',['Small orders pass, large ones are held','Everything passes, so as not to lose sales','The code decides at random for each order','The service is deleted, as it breaks down'],'The threshold depends on what you can lose. Written in advance, with a limit in number, it avoids a decision in a panic. An attacker may have caused this silence.'))
q(TX('What is the most likely?','''
visits      x 30 since 20:10
coming from an article + a TV site
pages read  5 per person
orders      x 25
''',['A success: add strength, block nothing','A flood: block all of the new visitors','A loop in the app: go back to yesterday','A theft of the accounts: close the login'],'They read and they buy. Add machines, lighten the pages, make a queue if needed. Keep an eye open: a real attack may hide in the crowd.'),
  TX('A shop is suddenly very busy. What is the most likely cause?','''
visits      x 30 since 14:02
coming from your app, version 5.2
address     /config, every second
14:00       app version 5.2 published
''',['A loop in version 5.2 of the app','An attack that imitates your app','A success of the new version 5.2','A flood which fills the network'],'It begins two minutes after the publication, and hits one address. Serve /config from a cache, correct the app, and stop the distribution of 5.2. Check all the same that nobody is imitating the app.'))

case('Down on Black Friday',
 TC('9:14 pm, the shop no longer answers. The dashboard:','''
line        6% used
processor   100%
visits      420 per second
 /search    390  one letter, random
 the rest    30  normal
orders      0 for 6 minutes
''',[
  S('What is the most likely?',['Heavy searches repeated by robots','A success of the Black Friday sales','A flood that fills up the whole line','A breakdown of the payment service'],'93% of the visits ask for the same heavy page, with a single letter: the widest search there is. Customers look for words, not letters.'),
  S('What do you do in the first minutes?',['Limit the search, and keep the rest open','Close the shop until tomorrow morning','Buy a line which is ten times as large','Restart the server every five minutes'],'The rest of the shop can live again at once: categories, cart, payment. The line is almost empty, and a restart would only help for a moment.'),
  S('And next week, what do you change?',['A lighter search, with its own limit','A search that is reserved for employees','A secret address for the search page','A bigger server, and the same search'],'At least three letters, a limited time of calculation, answers in the cache, a separate limit. With a bigger server, the attacker only sends a little more.')],
 'Find the page that costs, and not only the visitor who asks.'),
 TC('9:14 pm, another shop. The dashboard:','''
line        31% used
processor   100%
visits      900 per second
 products   varied, 6 per person
 coming from a video seen 2 M times
orders      x 12, then errors
''',[
  S('What is it?',['A real crowd, and a site too small','An attack that imitates real people','A flood which fills up the entire line','A theft of the accounts of customers'],'Varied pages, a known origin, and people who were buying until the errors. Nothing here looks like a robot.'),
  S('What do you do in the first minutes?',['Add machines, cut what is secondary','Block all the visitors from the video','Close the shop, to look for the attacker','Limit each visitor to one page a minute'],'Recommendations and reviews cut, home page served from the cache, a queue if it is not enough. Blocking would drive away the customers of the year.'),
  S('What do you check in the logs all the same?',['That no attack is hiding in the crowd','That each visitor has watched the video','That the line will exceed 100% at midnight','That the orders were all of the same price'],'Failed logins, tested cards, a series of refusals: a crowd is a good moment to be discreet. A look at these counters is enough.')],
 'A site that falls does not say why: look at what the visitors do.'))
ok(390/420*100,93,.5)

case('The shield is green',
 TC('The shop has a protection service. It displays "no attack", and yet the server is falling:','''
seen by the shield      40 visits/s
seen by the server   6,000 visits/s
source, for the server  not the shield
server address       in a DNS record,
                     name "old"
''',[
  S('What is happening?',['The attack goes straight to the server','The shield is counting visits wrongly','The shield itself attacks the server','The server counts each visit 150 times'],'5,960 visits a second do not pass through the shield. The old record shows the address of the server to anyone who looks.'),
  S('What do you do first?',['Accept only what comes by the shield','Delete the record "old" and then wait','Increase the level of the shield to high','Buy a second shield, from someone else'],'Refuse the rest, upstream of the server if possible: in the firewall of the host. The attacker already knows the address, deleting the record comes afterwards.'),
  S('The line of the server is now full, despite the refusal. What next?',['A new address, known only to the shield','The same address, with a shorter record','A bigger processor for refusing quicker','A message to the visitors to be patient'],'The refused visits still arrive at the line. A new address leaves the flood aimed at the old one. Ask the host to cut it.')],
 'A shield protects only those who stand behind it.'),
 TC('Another site. The server accepts only the addresses of the protection service, and yet:','''
attack page   /admin
source        address of the service
account       "cust-8812" (not ours)
our settings  /admin blocked
''',[
  S('How did the visit get through?',['By another customer of the same service','By guessing the password of our account','By a fault in the numbering of customers','By a visitor who imitated our settings'],'The attacker opened an account, and aimed at our server. The addresses are shared, our settings do not apply to their account.'),
  S('Which proof do you add?',['A certificate specific to our account','A longer list of the addresses allowed','A secret name for the page of /admin','A slower answer to unknown visitors'],'The server demands a certificate that only our configuration presents. A tunnel opened by the server gives a similar result. And /admin must have its own login in any case.'),
  S('Was the list of addresses useless?',['No: it already stops the direct visits','Yes: it should be removed straight away','Yes: it slows down each of our visitors','No: it is enough if we keep it secret'],'It removes most of the noise of the Internet. The certificate answers another question: "for whom does this visit come?" Keep both.')],
 '"Comes from the right place" does not mean "comes for us".'))

case('The bill of Monday',
 TC('Monday, 8:30. The manager forwards an email: "Budget exceeded, 380%." The console:','''
Paris     6 machines   as usual
Sao Paulo 55 machines  since Sat 23:40
created by  key "deploy-2023"
budget alert sent  Sun 04:10
''',[
  S('What do you think of it?',['A stolen key is used to compute for others','A success on the website in South America','An error of the bill, which will be corrected','A move of the site, decided by the host'],'A key of 2023, a region never used, a Saturday evening. The aim is generally to calculate for free. Ask the team, but without waiting for the answers.'),
  S('In what order do you act?',['Note, cut the key, stop the machines','Stop the machines, then cut the key later','Contest the bill, then look at the machines','Delete the machines and forget the key'],'A capture of the state and of the records takes a minute. The key goes first: it could restart everything. Contact the host as well, who knows these cases.'),
  S('What would have limited the bill, without waking anybody?',['A maximum of machines, and closed regions','An alert at 50%, in addition to the 100% one','An email sent to three persons, and not one','A console with the total written in larger type'],'The alert left at 4:10 on Sunday, and nobody read it. A limit acts by itself. The regions which are not used can be forbidden.')],
 'An alert needs somebody awake. A limit does not.'),
 TC('Monday, 8:30, another company: "Budget exceeded, 380%." The console:','''
Paris     6 machines   as usual
traffic   x 9 since Friday
 file     catalog.pdf, 180 MB
 asked by one address, a loop
key       nothing unusual
''',[
  S('What do you think of it?',['A file downloaded in a loop is billed to you','A stolen key has created hidden machines','The catalog has met with a great success','The six machines have become more expensive'],'One address, one file, thousands of times. It can be a badly written program as much as an ill intention: the remedy is the same.'),
  S('What do you do first?',['Limit this address, and serve from a cache','Delete the six machines which are in Paris','Remove the catalog from the site for good','Change all the keys of the cloud at once'],'The limit stops the expense, the cache reduces that of all the others. Look at how your host charges outgoing data: this varies greatly.'),
  S('And for the longer term?',['A lighter file, and a cap on the traffic','A price to pay for reading the catalog','A larger budget, so as to have no alert','A catalog of 180 MB cut into two halves'],'180 MB for a catalog is mostly images that are too heavy. Raising the budget only removes the message.')],
 '"Budget exceeded" does not say why: open the detail before cutting.'))

case('No more backups',
 TC('Friday, 6 am. The files are encrypted, a message demands money. The state of the copies:','''
A  daily, same cloud account
   deleted at 03:12 by "admin"
B  synced folder, second cloud
   encrypted since 03:40
C  weekly, other account, locked
   Sunday, 5 days old
''',[
  S('Which copy do you count on?',['C: the stolen account could not reach it','A: the daily copy is the most recent one','B: it is at another supplier, therefore safe','None: a copy 5 days old has no more value'],'A was deleted with the stolen rights, B copied the damage. C has 5 days of delay, but it exists.'),
  S('Do you restore C immediately on the same servers?',['No: in a clean place, after the entry is found','Yes: each lost hour costs money to the shop','Yes, but only after having paid the attacker','No: we must wait for the next weekly copy'],'The intruder still has "admin". On the same servers, they would begin again. A clean place, new access, then the data.'),
  S('How do you find part of the 5 lost days?',['With the payment service, emails and logs','With the copy A, by asking for it politely','With the copy B, by renaming all its files','They cannot be found in any way whatever'],'The payment service knows the paid orders, the emails sent contain the details. Think of it beforehand: these sources are part of the plan.')],
 'The copy that counts is the one the attacker could not touch.'),
 TC('Friday, 6 am. An attacker has encrypted the files of a company. One backup is intact, encrypted by the company itself, locked. The restoration begins:','''
06:30  copy found
06:40  "key required"
key    in the password manager
manager login: by the company account
company account: server encrypted
''',[
  S('What is blocking?',['The key depends on what is broken','The copy was encrypted by the attacker','The password of the manager is wrong','The lock on the copy ends next week'],'To open the copy, one needs the server that the copy must repair. The circle can only be seen by rehearsing.'),
  S('What gets you out of it today?',['An emergency access kept offline, if it exists','A new key, invented for the existing copy','A request to the attacker for their own key','A longer wait, until the server is repaired'],'An envelope in a safe, an administrator who has an independent access. Without this, the copy remains closed: a new key does not open an old lock.'),
  S('What do you change for the next time?',['The key in two places, and a yearly rehearsal','A copy without encryption, simpler to open','A key written in the name of the copy itself','A second server which holds the same manager'],'One place at least must depend neither on the server nor on the company account. An unencrypted copy would solve this problem by creating a worse one.')],
 'Rehearse with everything switched off: that is how the circles appear.'))

case('The address no longer answers',
 TC('Sunday, 7 am. Customers write: "Your site is dangerous." In the browser:','''
"Your connection is not private"
certificate   ended today at 00:00
server        running normally
renewal log   failed 34 times
              since 29 May
''',[
  S('What is it?',['An expired certificate, not an attack','A stolen certificate, used by a thief','A hacked server, which must be cut off','A fault in the browser of the customers'],'The server is well. The browser refuses because the date has gone by. Remain attentive to the cause of the 34 failures.'),
  S('What do you tell the customers?',['Do not pass the warning, we are repairing','Click on "Continue", there is no danger','Use another browser, it will work there','Nothing at all, it will be over by itself'],'Teaching people to pass the warnings would prepare the next trap. Say what is happening, and when it will be repaired.'),
  S('Renewed at 8 am. What do you still change?',['An alert on the days left, seen from outside','A certificate of ten years, to have peace','A reminder in the diary of the oldest person','A renewal by hand, on the first of the month'],'34 failures in silence: it was the watching that was missing. Ten years no longer exist for public sites: 200 days at most in 2026.')],
 'What renews by itself must complain when it cannot.'),
 TC('Sunday, 7 am, another company. Customers write: "Your site has changed." The checks:','''
server        running, no visitors
name leads to 198.51.100.77 (unknown)
certificate   valid, issued at 02:30
seller of names  login at 02:11
                 from a new device
''',[
  S('What is it?',['The domain name was turned away','The certificate has just expired','The server was replaced by a copy','The customers typed a wrong address'],'Somebody got into the account at the seller of names, changed the destination, then obtained a valid certificate, as they control the name.'),
  S('Whom do you contact first?',['The seller of names, by the emergency line','The supplier of the server, which is running','The browser makers, to refuse the page','The customers, to ask them for a capture'],'Only they can lock and give back the control. Prepare proofs of ownership beforehand. Warn the customers at the same time, by a channel that does not depend on this name.'),
  S('The name is given back at 10 am. What remains to be done?',['Emails and sessions received since 02:11','Nothing, because the site is back online','A new logo, to mark the difference well','A new server, since it had no visitors'],'During eight hours, their server may have received emails, passwords and cookies of visitors. Close the sessions, replace what passed, have the certificate of 02:30 revoked.')],
 'The server was perfect. It was the name that had been stolen.'))

case('The supplier is down',
 TC('10:20. Your payment supplier slows down. At 10:26, your entire site is down. The figures:','''
          10:15   10:22    10:26
payment    0.3 s    20 s     30 s
retries    0        3        3
calls/s    50       200      200
workers    12/100   100/100  100/100
''',[
  S('Why does the whole site fall?',['All the workers are waiting for the payment','The payment supplier has attacked the site','The site has received too many new visitors','The home page also needs the card number'],'Each worker waits 20 seconds, then tries again. None is left to display a simple page. The slowness of others has become your breakdown.'),
  S('What do you do now?',['Suspend the payment calls, say so on the site','Increase the retries, so that some succeed','Increase the wait to 60 seconds for each one','Restart the site every time it becomes full'],'The rest of the site comes back at once: catalog, carts, accounts. The customers keep their cart, and read "payment back soon".'),
  S('What do you build so that it does not happen again?',['A short time limit, and a switch that cuts','A second site, linked to the same supplier','A promise by the supplier not to slow down','A page that hides the breakdown from people'],'After 2 or 3 seconds, give up; after a few failures, stop calling for a while; and reserve a share of workers for the rest. The second site would wait in the same way.')],
 'A slow supplier is worse than an absent one: limit the wait.'),
 TC('11:00. Your cloud has a breakdown in one region. Your plan: "the second region takes over." The reality:','''
region 2    machines ready
database    copy up to date
switching   button in the console
console     login service: region 1
notes       wiki, hosted in region 1
''',[
  S('Why does the plan not work?',['The means to switch are in the broken region','The database of region 2 is several days late','The machines of region 2 were never bought','The second region is much too far from here'],'Everything is ready, except the button and the notes. The common point was in the tools of repair.'),
  S('What do you do now?',['Use the emergency access, if one was planned','Rebuild the site elsewhere, starting from zero','Delete region 1, so as to force the switching','Publish the password, so that others can try'],'Otherwise, inform the customers and follow the return of the supplier: rebuilding in a hurry often takes longer than the breakdown, and leaves holes.'),
  S('How do you make sure for the next time?',['Switch for real, with region 1 cut off','Read the plan again, all together, in a room','Add a third region, which nobody will test','Ask the supplier for a written explanation'],'The exercise shows what the plan forgets. Begin on a quiet day, warn, and keep the notes in two places, on paper if necessary.')],
 'The plan is worth what was tried, with the rest switched off.'))
if __name__=='__main__':
    fin('sec-cloud-1','Hosting, outages and backups','Expert level: floods by layer, servers reachable behind their shield, cloud rights, runaway bills, stolen names, certificates, attacked backups and suppliers that fail')
