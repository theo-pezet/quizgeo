# Sources : OWASP Threat Modeling Cheat Sheet, OWASP Top 10:2025, threatmodelingmanifesto.org, FIRST (CVSS, EPSS), CISA KEV.
from seclib import *

card('trust-boundary','Trust boundary','The line where data passes from a place you do not control to a place you do, or from few rights to more rights. Browser to server, supplier to you, public site to admin. Most checks belong just after such a line. If nobody has drawn it, each team believes that the other one checks.','The order form crosses it; so does the file sent every night by a partner.','The place where information changes from doubtful to relied upon, and must be checked.')
card('drawing-before-list','Drawing before list','Before looking for dangers, draw the parts and the arrows: who sends what to whom, and where it stays. Ten boxes on one page are enough. The drawing reveals what a list of pages hides: the export to a spreadsheet, the old server, the tool of the support team.','Browser, API, database, payment, emails, nightly export.','A one-page sketch of the parts of a system and what travels between them.')
card('chain-of-small-flaws','Chain of small flaws','An attack is often several steps, each one harmless in appearance: a visible email, a weak reset, an account with too many rights. Judged one by one, all are minor. Put end to end, they can lead to everything. Look for paths from the outside to what matters, not only for isolated defects.','Public list of staff, then a reset by phone, then the admin area.','Several minor weaknesses which, put end to end, lead to something serious.')
card('cheapest-way-in','Cheapest way in','An attacker who has a choice tends to take the way that costs least. A new lock on the front door changes little if the support team resets a password after a simple phone call. For each thing to protect, ask which way is the easiest today, and start there.','Strong login, but a shared password in an old document.','Looking for the easiest route today instead of reinforcing the strongest one.')
card('more-than-data','More than data','What attackers want is not only your customer file. Your domain can send believable emails, your server can compute or attack others, your pages can show a false payment form. A small site without secrets still has things worth taking. List them, or you will protect only the database.','A site without accounts, used to host a false bank page.','Counting reputation, computing power and trust among what can be stolen.')
card('motive-first','Motive first','Ask who would gain something, and how much effort it is worth to them. Robots try everything that is easy. A competitor wants prices, a former partner wants one address, a fraudster wants goods. The same page then calls for different protections. Without a motive, you fear everything equally.','For a ticket shop: resellers, long before spies.','Asking who would benefit, and what effort it is worth, before choosing defenses.')
card('honest-feature-misused','Honest feature misused','Nothing is broken, and yet it hurts: invitations used to send spam, a trial opened 500 times, a search that reveals who is a customer. Tests do not see it, since each request is allowed. For every function, ask what happens if someone uses it a thousand times, or with a bad intention.','"Invite a friend" sends 20,000 messages in your name.','Harm done by using an allowed function in a way nobody had wished.')
card('six-questions-per-arrow','Six questions per arrow','For each arrow of the drawing: can someone pretend to be another, change it, deny having done it, read it, block it, or gain more rights? This grid is known as STRIDE. It does not find everything, but it stops you from thinking only about theft.','Payment notice: could it be forged? Yes. So we check its signature.','A grid (impersonate, alter, deny, read, block, gain rights) applied to each exchange.')
card('evidence-of-use','Evidence of use','A flaw that is being used in real attacks comes before a more spectacular one that nobody uses. Public lists say so, such as the KEV catalog of the American agency CISA; EPSS estimates the chance of use in the next 30 days. Absence from the list does not prove that you are safe.','Score 7.5 but attacked this week: before a 9.8 out of reach.','Ranking first what attackers are really exploiting at the moment.')
card('score-without-context','Score without context','The usual severity score describes the flaw in general, not your case. The same 9.8 may be on a page open to all, or in a tool never loaded in production. Add your own facts: is it reachable, by whom, with what behind it? The result can go down, or up.','Medium score, but on the server that holds all the keys.','A general severity number has to be corrected by your own situation.')
card('how-far-it-spreads','How far it spreads','Suppose that this part falls: what else falls with it? One key for all customers, one account for all servers, and a small mistake becomes a general one. Separating does not prevent the first break, it limits what follows. It is often cheaper than one more wall.','A key per customer: one leak, one customer to warn.','Measuring what else is lost when one element is broken into.')
card('narrow-passage','Narrow passage','Several attack paths often go through the same point: the reset of accounts, the admin role, the deployment. Protecting this point cuts all of them at once. Draw the paths on the same sheet and look for where they meet, before correcting twenty details one by one.','Five paths, all through one support account: start with it.','The shared point where a single protection cuts several attacks.')
card('four-answers-to-a-risk','Four answers to a risk','You can reduce it, remove the function that carries it, pass on part of it, or live with it. Removing is often forgotten: data that you do not keep cannot leak. Passing on, by insurance or a supplier, moves money or work, rarely the whole responsibility towards your customers.','Birth date not needed: field deleted, risk gone.','Reduce, remove, pass on or live with: the possible decisions.')
card('accepted-with-a-name','Accepted with a name','Living with a danger is a decision, not a silence. Write what could happen, why we do not act, who decides, and when we look at it again. The person who signs must be able to pay for the consequences. Without a date, a temporary choice becomes the normal state.','Old export kept until 30 June, signed by the head of sales.','A danger left in place knowingly, with a person in charge and a review date.')
card('written-assumption','Written assumption','Every design rests on phrases like "only our app calls this address" or "this list is internal". Write them down, then ask what happens if they become false. Many incidents come from a sentence that was true three years ago. What is written can be checked; what is implied cannot.','"The partner checks the ages." Who has verified it?','An unspoken belief of the design, put on paper so that it can be checked.')
card('insider-by-mistake','Insider by mistake','People with legitimate rights also cause incidents: a file sent to the wrong person, a tired click, sometimes revenge, or an account taken over. A model that only looks at strangers misses them. Limit what one person can do alone, and keep a trace of large exports.','A trainee can export all customers: is it needed?','Taking into account those who already have rights, careless or hostile.')
card('supplier-in-the-walls','Supplier inside the walls','A chat widget, an accounting tool, an agency with an admin account: they act in your home with your rights. Their incident becomes yours. Draw them as parts of the system, note what each one can read or change, and how you would cut the access within the hour.','The booking tool can read every email: does it need to?','Including outside companies and their access in what you analyze.')
card('model-that-ages','Model that ages','The analysis is true on the day it is made. A new payment method, an AI assistant connected to the mailbox, a partner, and the drawing is wrong. Review it when an arrow or a right is added, and after each incident, rather than once a year out of habit.','New button "import from a web address": reopen the drawing.','Redoing the analysis when a function, a right or a partner is added.')
card('proof-that-it-holds','Proof that it holds','A protection written in a document is an intention. Try it: does the account without rights really get a refusal? Does the alert reach somebody at night? Is the copy really restored? Put this trial in the automatic tests if you can, because a later change can undo it in silence.','A test calls the admin address as a customer and expects 403.','Trying a defense for real, and again after changes, rather than believing in it.')
card('did-we-do-enough','Did we do enough?','Four simple questions guide the whole work: what are we building, what can go wrong, what do we do about it, and did we do a good job? The last one is often skipped. Go back to the main dangers, one by one: which measure answers it, and how do we know?','Danger 3, false refunds: limit set, tested on Tuesday.','Closing the analysis by checking that each main danger has a tested answer.')

q(Q('A shop receives, every night, a file of prices from a partner. The file is imported without any check. Where is the trust boundary?',['Between the file and the import','Between the import and the database','Between the shop and its customers only','Nowhere, as the partner has signed a contract'],'The file comes from a place that you do not control. A contract says who pays, it does not prevent a wrong price or a hacked partner. Check format and limits on arrival.'),
  Q('A public API and an admin API run on the same server. Is there a trust boundary between a customer and the admin functions?',['Yes: the rights change, even on one server','No: a boundary needs two separate machines','No: both of them are written by the same team','Yes, but only if the two use different languages'],'What counts is the change of control or of rights, not the number of machines. The passage from customer to admin must be checked on each request.'))
q(TX('Which arrow of this drawing deserves the first question?','''
Browser  -> API       (login)
API      -> Database  (internal)
Partner  -> API       (no login)
API      -> Emails    (internal)
''',['Partner to API: it enters without proof','API to Database: it carries the most data','API to Emails: it leaves the company','Browser to API: it is used the most often'],'An entry from outside, without identification, is the least protected of the four. Ask who can really send there, and what they can trigger.'),
  TX('What is missing from this drawing, according to the note?','''
Browser -> API -> Database
note: every Monday, sales opens
the customer list in a spreadsheet
''',['The export, and the place where it stays','The type of the browser used by customers','The brand of the database that was chosen','The number of customers who are in the list'],'The copy in the spreadsheet contains the same data, without the same protections. The drawing must show where the data really goes, not only the official path.'))
q(TX('Each point was rated "minor". What do you see?','''
1 the staff list is public
2 support resets by phone, no proof
3 support staff can open any account
''',['Together, they open any account','Three minor points stay minor','Only point 1 has to be corrected','Point 3 cannot be used from outside'],'Call support with the name of a colleague, obtain their access, open the account you want. Each step exists. Judge the path, then cut it where it is easiest, here at point 2.'),
  Q('An attack path has four steps, and all four are necessary. You can only correct one of them this week. What does this bring?',['This path is cut, while the correction holds','Nothing at all, since three steps are left open','A quarter of the path, so a quarter less risk','The whole system is now safe from the attacker'],'If each step is necessary, breaking one breaks this path. Other paths may exist, so continue afterwards. But one well chosen correction is worth more than four half finished.'))
q(Q('The login requires a passkey. But support replaces a lost passkey after a call, by asking for the date of birth. Which protection really decides the level of safety?',['The call to support, which is the easiest way','The passkey, because it is the strongest of all','The average of the two, as both are in service','Neither: a phone call is not a computer attack'],'Whoever wants the account will call. The recovery must require a proof of comparable strength, or a delay with a warning to the owner.'),
  Q('You have two days of work. Which question helps the most to choose where to spend them?',['Which way in is the easiest one today?','Which protection is the most modern one?','Which part of the code is the oldest one?','Which attack was in the newspapers lately?'],'Reinforcing what is already strong changes little for the attacker, who goes elsewhere. The easiest way gives the best return for two days.'))
q(Q('A small association has a site without accounts, without payment, without personal data. "Nobody would attack us." What do you answer?',['Its server and its domain are worth taking','True: there is nothing to steal on the site','True, as long as the site has few visitors','Only its texts are valuable: protect them'],'Robots look for any weak server, to host false pages or send messages. The victims would then see the name of the association. Updates and a strong hosting account are enough for a start.'),
  Q('Which of these can an attacker exploit even if the site stores no personal data at all?',['The confidence that visitors have in its address','The list of the customers and their past orders','The passwords of the customers in the database','The bank details which are kept for the refunds'],'The other three do not exist here. The good name of the domain does: a false page placed there looks true, and its emails pass filters more easily.'))
q(Q('A shop sells concert tickets that run out in ten minutes. Which attacker do you study first?',['Resellers who buy automatically, in great number','A spy who wants to read the source of the pages','A person who wants to deface the welcome page','A competitor who wants to copy the site design'],'The gain is immediate and repeated at each sale. The other three exist, but earn less here. The motive guides: limit per buyer, queue, checks on orders.'),
  Q('Why ask about the motive of an attacker before choosing the protections?',['It tells how much effort they will spend','It gives the name of the person to accuse','It replaces the search for flaws in the code','It proves that the attack will really happen'],'A robot gives up at the first obstacle; someone who gains a lot insists for weeks. The motive gives an order of size, neither a certainty nor a culprit.'))
q(Q('"Invite a friend" sends an email with a free text, from your domain. No bug. What is the danger?',['It becomes a free tool for sending spam','None: each sending is allowed by the rules','Friends may find that the text is too short','The email may arrive a few minutes too late'],'With a script, 20,000 messages go out in your name, and your domain ends up in the filters. Limit the number, remove the free text, watch the volume.'),
  Q('Before launching a function, which question reveals an abuse that the tests do not see?',['What if someone does it 1,000 times?','What if the page is displayed in dark mode?','What if the person types a valid address?','What if the server answers in 200 ms?'],'The tests check one correct use. Abuse is a correct use, repeated or diverted: trials, invitations, vouchers, reservations never paid.'))
q(Q('A customer says: "I never placed this order." You have no trace to show. Which of the six STRIDE questions was forgotten?',['Can someone deny having done it?','Can someone block the service?','Can someone read the exchange?','Can someone gain more rights?'],'It is the R of the grid, for repudiation. A dated record of the order, protected against changes, answers it. It helps in a dispute without being a proof by itself.'),
  Q('You apply the six STRIDE questions to "the payment service tells us that an order is paid". Which measure answers "can someone pretend to be the payment service?"',['Check the signature of the message','Encrypt the database where orders are','Limit the number of orders per customer','Display the amount again to the customer'],'Without that, anyone who knows the address can declare an order paid. The other measures answer other questions, such as reading or blocking.'))
q(TX('Both are on your public server, with a correction available. Which one first?','''
A  score 9.8  no known attack
              needs a rare option,
              which you do not use
B  score 7.5  attacked this week
              page open to everybody
''',['B: it is reachable and being used','A: 9.8 is higher than 7.5','Neither, before the next monthly update','A, as a rare option hides more dangers'],'The score describes the flaw in general. Here B is attacked now, and A cannot be reached with your settings. Correct A next: a setting can change.'),
  Q('A flaw is not in the public catalogs of flaws used in attacks. What can you conclude?',['No use has been listed, which is not a proof','Nobody in the world is using it at the moment','It cannot be exploited, so it may be ignored','Its severity score must be wrong, and too high'],'Catalogs list what has been observed and reported, with a delay. Presence is a strong reason to hurry. Absence only lowers the priority a little.'))
q(Q('A flaw with a medium score of 5.3 reveals the version of a library, on the server that holds the keys of all the customers. What do you do with the score?',['Correct it with your context, up or down','Keep it as it is, since it is an official one','Double it, because the keys are important','Ignore it, since a score is never useful'],'The score is a starting point. What is behind this server may raise the priority; if the detail leads nowhere, it stays low. Note your reasoning, not only the number.'),
  Q('An alert rates a flaw 9.8 in a tool that only runs on developers\' computers, to draw diagrams from their own files. What do you check first?',['If a file from outside can reach the tool','If the score was calculated on a Monday','If the visitors of the site have been warned','If another tool draws nicer diagrams faster'],'The general score supposes the worst use. If only their own files enter, the risk is low, and the update can follow the normal rhythm. If they open files that they receive, it changes.'))
q(Q('One key gives access to the files of all 300 customers. It leaks. With one key per customer, what changes when one of them leaks?',['One leak exposes one customer, not 300','The key cannot leak at all any more','The files become unreadable for the thief','The leak is discovered 300 times faster'],'The separation does not prevent the leak, it reduces its size. The keys must not be stored together in the same place, or a single theft would take them all.'),
  Q('Which question measures how far an incident would spread?',['If this part falls, what falls with it?','How many people have written this part?','How long has this part been in service?','How many visitors saw this part today?'],'The answer shows shared accounts, common keys, machines that open everything. It is often there that a separation costs little and changes a lot.'))
q(TX('You can protect one point this month. Which one?','''
path 1 phishing > support > accounts
path 2 old laptop > support > accounts
path 3 phone call > support > accounts
path 4 form bug > one single order
''',['Support, where three paths meet','The form, since it is a real bug','The laptop, as it is the oldest','The phone, as it needs no computer'],'Fewer rights and a second check at support cut paths 1, 2 and 3. The form is still to be corrected, but it leads to a single order.'),
  Q('Five attack paths go through the deployment account. What does this suggest?',['Protect this account before the five entries','Correct the five entries in alphabetical order','Create five deployment accounts, all identical','Remove the drawing, which is too alarming'],'One effort acts on five paths. Five identical accounts would multiply the entries. The entries remain to be treated, by order of ease for the attacker.'))
q(Q('A form asks for the date of birth, "in case it is useful". Nothing uses it. What is the best answer to the risk of a leak?',['Stop asking, and delete those collected','Encrypt it with the strongest algorithm','Insure the company against the data leaks','Accept the risk, as the form already exists'],'Data that does not exist cannot leak, and costs nothing to protect. Encryption is useful for what you really need to keep.'),
  Q('You entrust payments to a specialized company. What happens to the risk?',['Part of it moves, and some stays with you','All of it moves, thanks to the contract','Nothing moves, as the money is still yours','It disappears, because they are specialists'],'You no longer handle card numbers. But your page leads to theirs, your account there can be stolen, and your customers will turn to you.'))
q(TX('What is missing from this decision?','''
Risk: the old export has no login
Decision: accepted
Reason: replaced soon
''',['Who decides, and when we look again','The color of the risk in the table','The name of the developer at fault','The full source code of the export'],'"Soon" lasts for years. A person able to bear the consequences signs, and a date brings the subject back. Also write what would happen if the export leaked.'),
  Q('Who should accept the risk of a leak of the customer file?',['The person who answers for the consequences','The developer who found it, who knows it best','The newest member, who sees with fresh eyes','The supplier of the tool that contains the file'],'The one who finds describes and advises. The decision belongs to whoever would have to explain it to the customers and pay for it.'))
q(J('The design says: "the app never sends a negative quantity". A request arrives without the app. What is printed?','''
function total(order) {
  // the app checks qty
  return order.price * order.qty
}
console.log(
  total({ price: 40, qty: -2 }))
''',['-80','80','0','An error on qty'],'The sentence was true for the app, not for whoever writes the request by hand. The assumption had to be checked on the server.'),
  Q('Which sentence of a design should be checked first?',['"Only our app calls this address"','"The logo is displayed at the top"','"The list is sorted by date of order"','"The page exists in two languages"'],'If it is false, anyone can call without the checks of the app. An address can be observed and replayed by the owner of any phone. The other sentences do not protect anything.'))
q(Q('An honest employee can export the 80,000 customers in one click, and never needs to. What risk does this right create?',['Their mistake or stolen account exposes all','None, since the employee is an honest person','Only that of a slower server during the export','Only that of a file too big for a spreadsheet'],'Honesty does not protect from a stolen session or from a file sent to the wrong person. A right that serves no purpose is to be removed.'),
  Q('Which measure limits both a careless insider and a hostile one?',['A second person approves large exports','A longer password for the whole company','A message of welcome that recalls the rules','A faster computer for each of the employees'],'Alone, nobody takes everything out, whether by mistake or on purpose. The record of the requests also helps to understand afterwards.'))
q(Q('A chat widget, supplied by another company, is loaded as a script on your payment page. What can this script do, without any particular isolation?',['Read and change what is on the page','Only display its own small window','Only read the messages sent to the chat','Nothing, as it comes from another domain'],'A script included in the page runs with the rights of the page, whatever its domain. Ask whether a chat is needed on the payment page. If so, isolate it.'),
  Q('An agency that maintains your site is hacked. What should you already know?',['Which access it has, and how to cut it','Which computers its employees are using','Which other customers it is working for','Which insurance company it has chosen'],'Within the hour: close its accounts, change the keys it knew, look at its last actions. If you discover the list on the day itself, you lose the time that counts.'))
q(Q('The analysis dates from January. Which change requires reopening it first?',['An AI assistant can now read the emails','The menu now has a different background','The office has moved to another street','Two texts were corrected on the home page'],'A new reader of private data, which also reads messages written by strangers: new arrows, new rights, new path. The other changes touch no exchange.'),
  Q('When do you review the threat model of a site that changes every month?',['When an exchange or a right is added','On the first of January, once each year','When all the flaws have been corrected','When the person who wrote it is leaving'],'The change creates the danger, not the calendar. A yearly look is a good addition, to catch what slipped through.'))
q(J('The rule says "refused without the admin role". The test below checks it. What does it print?','''
const can = user =>
  user.role = "admin"
const visitor = { role: "guest" }
console.log(can(visitor)
  ? "opened" : "refused")
''',['opened','refused','undefined','guest'],'A single = assigns instead of comparing, so everyone passes. On rereading, the rule seems present. Only the trial with an account without rights shows that it does not hold.'),
  Q('The document says: "an alert is sent if 1,000 accounts are exported". How do you know that it holds?',['Trigger it in a test, and see who gets it','Read the document again with a colleague','Ask the supplier whether alerts do exist','Wait for a real export of 1,000 accounts'],'An alert may leave for an old mailbox, or never leave. The trial checks the whole chain, up to a person who reacts.'))
q(Q('The team has listed 40 dangers and corrected the 12 easiest. What do you ask to close the work?',['Are the most serious ones answered?','Is the list longer than last year?','Were the 12 corrected in one week?','Does the list have a nice layout?'],'Easy is not the same as important. Take the main dangers one by one: which measure, which proof, or who accepts the rest.'),
  Q('Put simply, which question comes first when you analyze the threats of a project?',['What are we building?','Which tool do we buy?','Who made a mistake?','What does the law say?'],'Without a shared picture of the system, the rest floats. Then come: what can go wrong, what do we do about it, and did we do a good job.'))

case('One day before the launch',
 TC('A rental site between private persons opens tomorrow. One day of work is left. The team has listed:','''
A  any member can read the messages
   of others by changing a number
B  the version of the server is shown
C  no limit on "forgot password"
D  the admin page uses a passkey,
   but its address is easy to guess
''',[
  S('What do you correct first?',['A: private messages are open to all','B: the version helps every attacker','D: an address must not be guessable','C: the emails cost a lot of money'],'A is certain, easy and serious: addresses, dates of absence, phone numbers. It takes one account and a number to change.'),
  S('Time is left for a second one. Which one?',['C: it floods people and helps guessing','B: it is the fastest one to be corrected','D: the page should have a secret name','None: a single correction is enough'],'Without a limit, the function can bombard a mailbox or test codes. B gives a clue, not an access. D is already held by the passkey.'),
  S('B is not corrected in time. What do you do?',['Note it, with a name and a date','Delay the launch until it is done','Say nothing, since it is minor','Buy a tool that hides versions'],'A small danger, known and dated, can wait a few days. What matters is that it does not disappear from the list.')],
 'Certain, easy and serious comes before visible and quick.'),
 TC('A booking site for doctors opens tomorrow. One day of work is left. The team has listed:','''
A  the list of patients is exported to
   a public link, with a random name
B  comments accept 5,000 characters
C  the admin has a password of 20
   characters, without a second factor
D  images are not compressed
''',[
  S('What do you correct first?',['A: whoever has the link reads it all','C: a password alone never suffices','B: 5,000 characters fill the disk','D: heavy images slow the site down'],'A link is copied, forwarded, kept in a history. For health data, access must depend on the person, not on the knowledge of an address.'),
  S('And then?',['C: one stolen password opens it all','D: the visitors will see it at once','B: a long comment hides an attack','A again, with a longer random name'],'A long password resists guessing, not a false page or a theft on the computer. The admin account sees all the patients: a second factor is worth the hour it takes.'),
  S('Someone says: "D is a security flaw, a slow site is unavailable." What do you answer?',['It is a quality issue here, for later','Yes: it must come before A and C','Yes: availability is worth the rest','No: images have no link with speed'],'Availability is part of security when somebody can bring the site down. A slow image does not give anybody this power.')],
 'The most valuable data and the simplest access decide the order.'))

case('The function that worked too well',
 TC('An online course offers a free month, without a card. No bug is reported. The figures of the week:','''
new accounts           4,100
addresses in + form    3,300
 (ana+1@, ana+2@ ...)
accounts that watch
 a single video            9%
machines behind them      12
'''.replace(' ...',''),[
  S('What is happening?',['Trials are created in series by a few','A successful campaign brings students','The database creates accounts twice','Hackers have stolen 3,300 accounts'],'Twelve machines, addresses numbered in a row, almost no video watched. Each request is valid; it is their repetition that tells the story.'),
  S('What do you ask before correcting?',['What do they gain, and what do we lose?','Which country do these machines come from?','Which developer has written the form?','How many videos does the course contain?'],'Resale of accounts, copying of videos, or inflating a figure: the answer changes the protection. And if it costs nothing, a light measure is enough.'),
  S('It is resale of accounts. Which measure do you try first?',['One trial per real address, and a limit','A blocking of all addresses with a plus','The end of the free trial for everybody','A longer password for the new accounts'],'Treat ana+1 and ana as one person for the trial only, and limit the creations per machine. Refusing every plus sign would block honest people who use it.')],
 'Abuse is often a series of perfectly valid requests.'),
 TC('A shop gives 10 euros to whoever recommends a friend who places an order. The figures of the week:','''
vouchers given         2,600
orders cancelled after
 the voucher             88%
delivery addresses        31
''',[
  S('What is happening?',['Orders are cancelled after the reward','Customers are unhappy with the parcels','The voucher is given to the wrong friend','The delivery service cancels the orders'],'31 addresses for 2,600 vouchers: the same people recommend themselves, collect, then cancel. The rule allows it, the code does what was asked.'),
  S('Where is the defect?',['In the rule: the reward comes too soon','In the server: it answers far too fast','In the password: it is much too short','In the display: 10 euros is too visible'],'Nothing is broken technically. The order of the steps allows people to be paid before having bought.'),
  S('What do you change first?',['Pay after the end of the return period','Limit each order to a single article','Ask for the password again on each order','Delete the accounts of all the sponsors'],'The gain disappears for whoever cancels, and honest sponsors only wait. Vouchers already given must then be examined, without accusing everybody.')],
 'When the rule is at fault, no amount of code corrects it.'))

case('The report with 212 lines',
 TC('A scanner gives 212 alerts. The manager wants "zero alert by Friday". You look at four of them:','''
1  9.8  library in the test tools
2  8.1  login page, correction ready
3  6.5  header missing, static page
4  5.0  backup file, public address,
        contains customer emails
''',[
  S('Which one worries you the most?',['4: the data is already within reach','1: it has the highest score of the four','3: a header protects the entire site','2: a login page is attacked every day'],'5.0 judges a kind of defect. In your case, customer emails can be downloaded right now, by anybody who finds the address.'),
  S('What do you do about number 4, beyond removing the file?',['Look in the logs for who downloaded it','Change its name, so that it is harder','Put it back once the scanner has passed','Reduce its size to limit the damage'],'If it was read, it is a leak of personal data, with what follows: evaluation, record, perhaps notification. Then look for what creates this file.'),
  S('What do you answer to "zero alert by Friday"?',['Here are the ones that count, in order','Agreed: we begin with the easiest ones','Agreed: we shall switch the scanner off','It is no use: a scanner is always wrong'],'The number of alerts is not the level of risk. Propose: 4 today, 2 tomorrow, then the rest by exposure, with reasons for those left.')],
 'Sort by what can really happen to you, not by the number in red.'),
 TC('Another scanner, another site. Four alerts:','''
1  9.1  payment page, being used in
        attacks, correction ready
2  9.8  image tool, not installed on
        the server (file left over)
3  4.3  cookie without SameSite,
        language preference only
4  7.2  admin page, reachable only
        through the company network
''',[
  S('Which one do you treat first?',['1: open to all, and attacked already','2: it has the highest score of the four','4: the admin page is the most precious','3: cookies concern all of the visitors'],'Reachable, used in real attacks, with a correction ready, on the page that handles payments: everything points the same way.'),
  S('What do you do about number 2?',['Check that nothing loads it, then delete','Correct it before the one on payments','Leave it, as it is not installed today','Raise its score to 10, to be careful'],'A tool that is not installed exposes little, but a file left in a public folder can sometimes be called directly. A minute to check, a minute to delete.'),
  S('And number 3?',['Low: this cookie gives access to nothing','High: every cookie identifies somebody','High: 4.3 is above the average of zero','None: SameSite does not exist any more'],'The cookie holds a language. The same defect on the session cookie would be another matter. The context decides, once again.')],
 'The same score can be an emergency on one site and nothing on another.'))

case('Can we conclude?',
 TC('Two weeks ago, a shop added a limit on its login page. The team announces: "Attacks have been divided by ten."','''
failed logins per day
before          20,000
after            2,000
successful logins from
 new devices     same as before
''',[
  S('What do the figures prove?',['Fewer failures are recorded, no more','Ten times fewer accounts are stolen','The attackers have left the shop for good','The limit is badly set, as failures remain'],'A blocked request is perhaps not counted as a failure. And the attackers may have slowed down or changed method. The number of failures is not the number of thefts.'),
  S('Which figure would tell you more?',['Accounts really taken over, each week','The number of pages seen by each visitor','The number of passwords that are too short','The speed of the login page after the limit'],'It is what we want to avoid. Reports of customers, changes of address followed by an order, passwords known to have leaked: several clues must be combined.'),
  S('What do you decide meanwhile?',['Keep the limit, and measure thefts','Remove the limit, since it is useless','Stop there, as the target is reached','Block all the logins from new devices'],'The limit is reasonable and costs little. It is the conclusion that goes too far, not the measure.')],
 'A protection that changes a figure has not necessarily changed the risk.'),
 TC('A site moved its admin page behind a company VPN three months ago. The report says: "No intrusion since then: the VPN works."','''
intrusions in the 3 years before    0
intrusions in the 3 months after    0
alerts tested since                 0
''',[
  S('What do these figures prove about the VPN?',['Nothing yet: there were none before either','It works: there was not a single intrusion','It is useless: there was nothing to stop','It is dangerous: the alerts are not tested'],'Zero before, zero after: the figure cannot show an effect. The measure may be excellent; it is the argument that is empty.'),
  S('What does the last line add to your doubts?',['An intrusion could have gone unnoticed','The VPN has probably not been installed','The alerts have been cancelled by the VPN','The intrusions are counted by hand each day'],'"No intrusion" means "none seen". Without tested alerts, we do not know what we would have seen.'),
  S('How do you check the measure itself?',['Try the admin page from outside the VPN','Wait three more months, without changing','Count the employees who dislike the VPN','Ask the supplier if the VPN is a good one'],'The promise is precise: unreachable from outside. It is checked in five minutes, on all the addresses that lead to this page, and again after each change of network.')],
 'The absence of a problem proves something only if we would have seen it.'))

case('Living with it, or not?',
 TC('A supplier will only correct a flaw in three months. The function concerned: the import of invoices. The facts:','''
who can use it   12 employees
what it allows   read files of the
                 server
what is there    keys of the database
without it       2 h of typing a week
''',[
  S('What do you propose first?',['Switch the import off until corrected','Accept the risk: only employees use it','Wait three months, without saying a word','Warn the 12 employees not to abuse it'],'Two hours a week against the keys of the database. One stolen account out of twelve is enough. When the function costs little to lose, removing it is the best answer.'),
  S('The management refuses: the import must stay. What next?',['Move the keys, isolate the import, watch it','Resign yourself: the decision has been taken','Hide the button of the import in the menu','Ask each of the 12 for a longer password'],'If the flaw remains, reduce what it gives: nothing precious within reach, an isolated machine, an alert on use. A hidden button does not close the address.'),
  S('What do you write down?',['The danger, the measures, a name, a date','The names of the twelve employees at risk','That the supplier is the only one at fault','Nothing, in order not to leave any trace'],'The remaining risk is described and signed by someone who can bear it, with a review on the day of the correction. A trace protects everybody.')],
 'Remove, reduce, then accept what remains, in this order.'),
 TC('A supplier will only correct a flaw in three months. The function concerned: the online payment. The facts:','''
who can use it   everybody
what it allows   see the first name on
                 the previous order
without it       no more sales
''',[
  S('Do you switch the payment off?',['Not at first: the loss would be greater','Yes: a known flaw must never stay online','Yes: a first name is a very secret thing','No: a supplier is responsible for its flaws'],'A first name of a stranger is personal data, so it matters, but the company lives from its sales. Look at once for a way to hide the defect, and note this leak of personal data in the register.'),
  S('Which measure do you look for?',['Hide the first name on our own page','Ask customers to give a false name','Display a message that apologizes','Pay the supplier to answer in 2 months'],'If our page displays what the supplier sends, we can stop displaying it. Check that the name is no longer sent to the browser either, since a hidden text remains readable.'),
  S('What can change this decision?',['The flaw shows more than we believed','A visitor finds that the page is slow','The supplier changes its logo and name','Sales go up during the following month'],'If addresses or cards appear, the balance reverses. A decision on a risk is valid for the facts known on that day.')],
 'Living with a flaw for three months can be right or wrong: it is the facts that decide.'))

case('The new assistant',
 TC('A company connects an AI assistant to its support mailbox. The arrows of the drawing:','''
customers  -> mailbox -> assistant
assistant  -> customer file (read)
assistant  -> email (send)
''',[
  S('Where does doubtful text enter?',['In the emails written by strangers','In the customer file kept by the team','In the model, trained by its supplier','In the replies sent by the assistant'],'Anybody can write to the mailbox. A message can contain instructions intended for the assistant, not for a human being.'),
  S('What is the most serious path?',['An email makes it send the customer file','An email makes it answer a little too late','An email makes it write in a rude manner','An email makes it forget the last question'],'Private data, text from strangers, and a way out: the three together allow a leak. No filter is known to stop every hidden instruction.'),
  S('What do you change in the drawing?',['It prepares the reply, a person sends it','It gets a longer list of forbidden words','It reads the emails twice before sending','It is asked, in its settings, to be careful'],'The way out goes through a human. Also give it only the file of the customer who writes, not the whole base. Cutting an arrow is stronger than asking for caution.')],
 'Draw the arrows, and remove one of the three.'),
 TC('A company connects an AI assistant to its public website. The arrows of the drawing:','''
visitors   -> assistant
assistant  -> public help pages (read)
assistant  -> no other access
''',[
  S('A visitor makes it say anything at all. Which data can leak?',['None that is private: it has no access','The customer file, through a clever phrase','The passwords, if the visitor insists a lot','The emails of the team, read by the model'],'What it cannot reach, it cannot reveal. That is the strength of rights over instructions. Its own settings can still come out, so put no secret there.'),
  S('Which dangers remain?',['Wrong answers, and the bill for its use','The theft of the orders of other visitors','The deletion of all the public help pages','The sending of false emails to customers'],'It can invent a refund rule, or be used by a robot day and night. Limit the use per visitor, and show the official page next to the answer.'),
  S('Next month, it will be able to cancel orders. What do you do?',['Redraw: a new right, so new paths','Nothing: the assistant stays the same','Change its name, to warn the visitors','Wait for a first complaint, then look'],'The model of today was reassuring because it could do nothing. Before opening this right: whose order, confirmed by whom, and with which limit?')],
 'An assistant is harmless or dangerous depending on its arrows.'))
if __name__=='__main__':
    fin('sec-threat-1','Thinking like an attacker','Expert level: borders of trust, chains of small flaws, misuse of normal functions, order of priorities, accepted risks and proof that a defense holds')
