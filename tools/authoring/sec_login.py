# Sources : NIST SP 800-63B-4 (août 2025), OWASP Credential Stuffing, Forgot Password, Multifactor Authentication, Session
# Management et Transaction Authorization Cheat Sheets, RFC 9700 (OAuth 2.0 Security BCP), W3C WebAuthn, CNIL (MFA, 2025),
# Google (Device Bound Session Credentials, avril et mai 2026).
from seclib import *

card('three-counters','Three counters','A limit per address stops one machine, not 5,000 that each try twice. A limit per account stops insistence on one person, not one try on each of 100,000. So count in three places: per account, per origin, and for the whole site. The third shows an attack that the first two do not see.','2 failures per address, but 40,000 failures in one night.','Limits set per person, per origin and overall, because each one misses something.')
card('locking-as-a-weapon','Locking as a weapon','If five errors close an account, anybody can close the account of anybody, only by typing errors. A whole company can be shut out on a Monday morning. Prefer growing delays, an extra check, or a limit that spares devices already known. Close completely only with a quick way back.','Five wrong tries by a stranger, and Ana can no longer work.','A protection against guessing turned round to keep the real owner out.')
card('success-that-worries','Success that worries','Failures make noise, but the danger is the login that succeeds. Look at what surrounds it: new device, unusual network, a hundred accounts opened from the same place, then at once a change of address. No clue is a proof. Several together justify asking for one more check.','Right password, new device, email changed within a minute.','Judging a correct login by its circumstances and by what follows it.')
card('answer-by-degrees','Answer by degrees','Between "let in" and "block" there are steps: slow down, ask for a second proof, limit serious actions for a day, warn the owner. The stronger the doubt and the more serious the act, the higher the step. An honest person who is mistaken for a robot then loses a minute, not an account.','Doubt on login: reading allowed, bank details frozen for 24 h.','Choosing among several reactions according to the doubt and to what is at stake.')
card('recovery-is-a-login','Recovery is a login','"I lost everything" is a second entrance, often less guarded than the first. Its level of proof fixes the real level of the account. Give backup codes in advance, encourage a second passkey, impose a delay and a warning for the hard cases. Support must follow the same rules.','Passkey required, but a call and a birth date replace it.','The way back into a lost account must be as demanding as the ordinary way in.')
card('emergency-door-left-open','Emergency door left open','You add passkeys but keep the password and the code by SMS as a second choice. A false page only has to say "passkey unavailable" and ask for the rest. For those who have a passkey, close the weaker methods, or make them slow, reported and limited. Otherwise the best lock is optional.','"Try another way", and the code goes to the thief.','A weaker method kept beside the strong one, towards which the victim is pushed.')
card('page-that-relays','Page that relays','The false page does not only store the password: it sends it to the real site at once, shows the real request for a code, passes on the answer, and keeps the session obtained. The code was right and served once, for the wrong person. Codes typed by hand, by SMS or from an application, do not resist this.','The victim sees their real account, and so does the attacker.','An imitation placed in the middle, passing everything on live to the real site.')
card('proof-tied-to-the-address','Proof tied to the address','A passkey answers only for the site where it was created: the browser checks the real address, and the signature is of no use elsewhere. A person can be deceived by a lookalike name, the browser is not. It is this link, more than the fingerprint, that resists false pages.','On examp1e.com, the passkey of example.com is not offered.','A login that the browser refuses to use on an imitation, even if the person believes it.')
card('copied-or-locked-key','Copied or locked key','Some passkeys are copied between your devices by an account at Apple, Google or a password manager. Losing a phone is then less serious, but this account becomes precious. Others stay locked in one device or key: stronger, with a spare to plan. Choose according to the people, not on principle.','Customers: copied keys. Administrators: two physical keys.','Choosing between a passkey that follows the person and one that stays in one object.')
card('after-the-login','After the login','Malware on the computer does not need the password: it takes the cookie of a session already open, second factor included. Shorten sessions for serious uses, ask again before sensitive actions, let people close their devices from a list. Browsers are beginning to tie a session to the device: worth following.','Session copied at 10:00, used from elsewhere at 10:05.','Once the door is open, the proof of entry itself can be stolen and used elsewhere.')
card('close-the-others','Close the others','Changing a password does not put out whoever is already inside, unless you decide it. After a reset or a suspicion, end the other sessions, cancel the renewal tickets, and show what was changed: recovery address, second factor, API keys, forwarding rules. Otherwise the intruder watches the repair.','Password changed at noon, old session still active at 5 pm.','Ending all the open accesses when an account is repaired.')
card('silent-change-of-address','Silent change of address','Whoever changes the email of an account can then reset the password calmly. Ask for a fresh proof before this change, warn the old address, give it a link to cancel, and wait before allowing payments. The message to the old address is often the only alarm that the owner will receive.','"Your address has been changed. Not you? Cancel here."','Modifying the contact details of an account in order to take control of it.')
card('read-what-you-approve','Read what you approve','A code that only says "482913" can approve anything. Show the action in the message: 900 euros to an account in the name of X. And tie the code to this action: if the amount changes, it no longer works. The person can then notice that they are not doing what they thought.','"Pay 900 EUR to M. Durand? Code 482913."','A confirmation that displays the amount and the recipient, and is valid for them alone.')
card('code-for-someone-elses-device','Code for someone else\'s device','To connect a television, you type a short code on your phone. An attacker starts this connection at home, then sends you the code: "type it to join the meeting". The page is the real one, the login too, and the access goes to them. Offer this path only to devices that need it.','Real address, real login, but the session opens elsewhere.','Tricking a person into approving, on the true page, a connection begun by the attacker.')
card('accounts-joined-by-email','Accounts joined by email','A person arrives with "Continue with X", and an account already exists with the same email. If you join them without checking, someone who registered this address first keeps an access. Join only if the address was verified on both sides, or after a login to the old account.','Account created by a thief with the email of Ana, before Ana came.','Two ways of logging in merged because they show the same address, without proof.')
card('who-issued-this-ticket','Who issued this ticket?','A correctly signed ticket is not enough: it must have been issued by the expected service, for your application, and still be valid. With several login providers, keep in the session which one you called, and refuse an answer from another. Otherwise a true ticket made for another site opens yours.','Ticket for the "games" app presented to the "bank" app.','Checking the issuer and the intended recipient, as well as the signature.')
card('renewal-used-twice','Renewal used twice','Each time a renewal ticket is used, a new one replaces it and the old one dies. If the old one comes back, two people hold it, without knowing which is the thief. So cancel the whole chain and ask for a new login. Plan for the honest case too: two tabs that renew at the same moment.','Ticket 7 comes back after ticket 8: everything is cancelled.','Discovering a stolen ticket because it is presented again after its replacement.')
card('a-robot-pays-a-price','A robot pays a price','Puzzles such as "select the buses" are solved by programs and by paid people, and they put some honest people off. They do not say who is human, they raise the cost. Use them as one step among others, only in case of doubt, with an accessible alternative, and look at what they really change.','A thousand puzzles solved for a few dollars.','A test for visitors which makes an attack dearer without really stopping it.')
card('tell-the-owner','Tell the owner','The owner knows better than you whether it is them. Warn them of a new device, a change of address, a second factor withdrawn, with a simple way to say "not me". Without too many messages: an alert at every login is no longer read. Do not put a link that asks for the password.','New device in Lyon, 9:12. Not you? Close this session.','A well chosen message to the person concerned, who can cancel the act.')
card('honest-people-blocked','Honest people blocked','When attacks are rare, even a good detector accuses mostly honest people. Out of a million logins with 1,000 attacks, 1% of errors makes about 10,000 innocent people stopped. Count both sides: thefts avoided and customers put off. This is why a doubt calls for a check, not a sentence.','950 thieves stopped, but 9,990 customers too.','Weighing the normal visitors wrongly stopped against the attacks avoided.')

q(TX('What do these figures show?','''
failures in one night      40,000
different addresses        21,000
failures per address      about 2
accounts tried             39,500
''',['An attack spread over many machines','Forgetful customers after a holiday','A single machine that insists heavily','A fault in the counter of the failures'],'Each machine stays under the limit per address, and each account sees about one try. Only the total for the site gives it away.'),
  J('Limit: 5 tries per address. How many tries pass in total?','''
const tries = []
for (let ip = 0; ip < 1000; ip++)
  for (let n = 0; n < 5; n++)
    tries.push(ip)
const seen = {}
let passed = 0
for (const ip of tries) {
  seen[ip] = (seen[ip] ?? 0) + 1
  if (seen[ip] <= 5) passed++
}
console.log(passed)
''',['5000','5','1000','0'],'1,000 addresses multiplied by 5: nobody goes over the limit. It remains useful against a single machine, but it must be accompanied by a count per account and for the whole site.'))
q(Q('A site locks an account for 24 hours after 5 errors. What can a dishonest competitor do?',['Keep the customers locked out on purpose','Read the passwords of customers who fail','Get into the accounts at the sixth attempt','Make the site forget all of the passwords'],'It is enough to know the email addresses and to type anything. The protection becomes the weapon. Growing delays and known devices avoid this trap.'),
  Q('The NIST guide of 2025 asks for a limit on consecutive failures per account. Which additional measure does it suggest to avoid shutting out the true owner?',['Longer and longer waits after each failure','A total removal of the limits on failures','A password that has to be changed monthly','A list of questions about the childhood'],'It sets a ceiling of 100, which can be lower, and suggests growing waits, a robot check, or taking the context into account. Forced regular changes are ruled out by the same guide.'))
q(TX('Which login deserves a check first?','''
A  3 errors, then success, usual
   phone, usual hour
B  first try, new device, then email
   changed after 40 seconds
C  first try, usual computer, abroad
''',['B: right password, but odd follow-up','A: three errors point to a guess','C: a trip abroad is a sure sign','None: all three passwords are right'],'The thief knows the password, so does not hesitate. New device and immediate change of email: together, they justify stopping the change until a second proof.'),
  Q('In one hour, 140 different accounts log in successfully from the same unknown server. What do you think of first?',['Stolen passwords that have been reused','140 customers who share the same office','A very successful advertising campaign','A fault in the clock of the login server'],'An office is possible, but it is known and stable. A new server, with 140 successes, looks like a sorted list. Protect these accounts, then check with a few owners.'))
q(Q('The doubt is moderate: new device, known country, right password. The person only wants to read their orders. What do you do?',['Let in, but check before serious actions','Block the account until a call to support','Do nothing special, as the password is right','Ask for a copy of an identity document'],'The reaction follows the stake: reading is not very dangerous, changing the bank details is. A new phone is a banal event.'),
  Q('Why have several levels of reaction rather than "accept or refuse"?',['An error then costs a minute, not an account','It looks more modern to the visitors of the site','It avoids having to look at the login records','It makes the second factor useless in the end'],'Detection will be wrong at times, in both directions. Reactions of growing strength limit the cost of each mistake.'))
q(Q('An account is protected by a passkey. Support gives access back to whoever knows the date of birth and the address. What is the real level of protection?',['That of the date of birth and the address','That of the passkey, which is the main way','Halfway between the two, on average of days','That of the password, though it is not used'],'The attacker chooses the entrance. Dates and addresses are found in leaked files. Recovery needs a proof prepared in advance, or a delay with an alert.'),
  Q('What most reduces the difficult cases of recovery?',['Registering two means of login from the start','Asking more secret questions at registration','Making support available during the night too','Allowing the password to be sent by email'],'Two passkeys on two devices, or backup codes put away: the loss of one is no longer a drama. This is what the NIST guide encourages.'))
q(Q('A site accepts a passkey, or a password with a code by SMS. A false page displays: "passkeys are unavailable today". What does it want?',['To push towards the method it can relay','To repair the passkeys of the victims','To make the victim buy another phone','To copy the passkey of the victim'],'The passkey does not work on its address, so it steers towards what can be typed. A customer who has a passkey should no longer be able to go down without friction.'),
  Q('Most customers now have a passkey. What do you do with the password and the SMS code for these accounts?',['Close them, with a guarded recovery','Keep them, in case it may be useful','Display them first, by force of habit','Ask for them in addition every time'],'As long as they are accepted, the account is worth what they are worth. If closing is too abrupt, add a delay and an alert when someone goes down.'))
q(Q('A false page relays everything live to the real site. The victim types the password, then the 6-digit code of their application. What does the attacker obtain?',['An open session, thanks to a valid code','A code that is too old to be of any use','The password only: the code is protected','Nothing: the code changes every 30 seconds'],'The code is sent within the second. It is right and used once, by the attacker. Hence the interest of a proof that depends on the address of the site.'),
  Q('Which of these logins best resists a page that relays everything live?',['A passkey, checked by the browser','A 6-digit code from an application','A code received by SMS on the phone','A code sent to the email address'],'The three others are numbers that a person can type anywhere. The passkey only answers for the address where it was created.'))
q(J('The browser looks for the passkeys that match the address of the page. What does this simplified code print?','''
const keys = [
  { site: "example.com" }]
const find = host => keys.filter(k =>
  host === k.site ||
  host.endsWith("." + k.site))
console.log(
  find("examp1e.com").length,
  find("login.example.com").length)
''',['0 1','1 1','1 0','0 0'],'One letter changed, and there is nothing to offer. The eye can be mistaken, the comparison is not. Real browsers apply finer rules, on the same principle.'),
  Q('What makes a passkey resistant to false pages?',['It is tied to the real address of the site','It uses a fingerprint that nobody can copy','It is longer than an ordinary password','It is changed automatically every month'],'The fingerprint or the PIN unlocks the key on the device, and is not sent to the site. It is the link with the address which blocks the imitation.'))
q(Q('Passkeys copied between devices by an online account: what must be protected in turn?',['The account which copies the passkeys','The cable that connects the two devices','The screen on which the site is displayed','The email address of the site visited'],'Whoever takes this account may, depending on the service, recover the keys. It deserves a strong second factor. In exchange, a lost phone no longer locks you out.'),
  Q('Which choice fits two administrators who can delete everything?',['Two physical keys each, one kept as a spare','One key shared by both, kept in a drawer','A single physical key each, without a spare','A code by SMS, as everyone owns a phone'],'A key that does not leave its object limits copying, and the spare avoids being locked out. A shared key prevents knowing who acted.'))
q(Q('Malware copies the session cookie of a person who logged in with a passkey. The site only checks this cookie. What can the thief do?',['Use the session, without the passkey','Nothing, since the passkey protects it','Create a copy of the passkey as well','Only read the pages without a login'],'The passkey protected the entrance, and the entrance is behind us. Short sessions, a new proof before serious acts, and a session tied to the device reduce this risk.'),
  Q('Chrome began in 2026 to offer sessions tied to the device, on Windows first. A site adopts it. What does it change?',['A stolen cookie soon stops working elsewhere','Malware can no longer be installed on the PC','Passwords are no longer needed on this site','The session never expires on any of the devices'],'A key kept by the device must renew short cookies. Malware that acts from this same device remains a danger, and other browsers must be handled as before.'))
q(J('Ana changes her password. What does this code print?','''
const account = { pass: "old" }
const sessions = ["ana-pc", "thief"]
function change(p) {
  account.pass = p
}
change("new")
console.log(sessions.length)
''',['2','1','0','undefined'],'Nothing links the password to the open sessions. The thief is still there. You have to decide it: end all the others, then record it.'),
  Q('An account was taken over, then given back to its owner. Which check is most often forgotten?',['What the thief added: address, key, device','The color chosen for the page of the account','The number of characters in the new password','The date on which the account was created'],'A forwarding rule, an API key, a second passkey: the thief leaves a way back. Go through the list with the owner, and end the sessions.'))
q(Q('An intruder is in an open session. They change the email address of the account. Which measure gives the owner a real chance?',['A message to the old address, with "cancel"','A message to the new address, with "welcome"','A line in the history of the account, unread','A new address that must be typed two times'],'The old address is the only one that the intruder may not control. Also ask for a fresh proof before the change, and wait before the payments.'),
  Q('Which sequence is the most typical of a stolen account?',['Email changed, then a password reset','Photo changed, then a comment posted','Order placed, then a parcel received','Page read, then the session is closed'],'The first act serves to lock the owner out, the second to settle in. A delay between the change of address and serious acts breaks the sequence.'))
q(Q('A bank sends: "Your code: 482913". A thief on the phone says: "Read it to me, to cancel a fraud." What does the message lack?',['The amount and the recipient of the payment','The name of the employee who has sent it','A longer code, with letters and figures','A sentence of politeness and a signature'],'"Pay 900 EUR to M. Durand" would contradict the story of the thief. Some people would still be fooled, but they would have a chance to see it.'),
  J('The code is tied to the action. What does this print, if the amount changes on the way?','''
const sign = a =>
  a.to + ":" + a.amount
const approved = sign(
  { to: "Lea", amount: 90 })
const asked =
  { to: "Lea", amount: 9000 }
console.log(
  sign(asked) === approved)
''',['false','true','90','9000'],'What was approved is this payment, not "a payment". In reality, a cryptographic signature is used, not a simple text.'))
q(Q('A message: "To join the meeting, type the code BX7K on the official page." The address is indeed the official one. What is the risk?',['Approving the connection of another device','None: the page belongs to the real service','Receiving too many invitations to meetings','Seeing the code expire before the meeting'],'The attacker started the connection and is waiting. The check of the address, so useful elsewhere, does not help here. Never type a code received from somebody: it must come from your own device.'),
  Q('Your service offers the login by short code, meant for televisions. None of your customers uses a television. What do you do?',['Switch this path off, since nobody needs it','Keep it: one more choice is always welcome','Make the code longer, and keep the function','Display the code in red so that it is noticed'],'An unused path only serves attackers. If a few need it, limit it to them, and show clearly which device is asking.'))
q(Q('A thief creates an account with the email of Ana, without confirming it. Later, Ana arrives with "Continue with X", same email. The site joins the two. What happens?',['The thief keeps a way into her account','Ana loses her account at the X service','The thief receives the password of Ana','Nothing: both of them are the same Ana'],'Their password still works on the joined account. Do not join to an address that was never confirmed: delete this empty account, or ask for a proof.'),
  Q('To recognize a person who comes back with "Continue with X", what do you store?',['The stable identifier given by X','The email address given by X','The first and last name given by X','The photo of the profile given by X'],'An email can change, or be given to someone else. The standard foresees an identifier (sub) that is unique at this provider and is not reassigned: store it with the name of the provider.'))
q(J('The signature is correct. What does this code print for a ticket intended for another application?','''
const ticket = { iss: "login.example",
  aud: "games", signed: true }
const ok = t => t.signed
  && t.iss === "login.example"
  && t.aud === "bank"
console.log(ok(ticket))
''',['false','true','games','undefined'],'True issuer, wrong recipient. Without the last line, a ticket obtained by a small game would open the bank. The expiry must be checked too.'),
  Q('Your site accepts two login providers, A and B. The attacker controls B. What does the security guide for OAuth (RFC 9700) ask you to do against a confusion between the two?',['Remember which was called, and compare','Accept the first answer that comes back','Choose A as soon as an answer is unclear','Send every answer to the two providers'],'The response can carry the identity of the issuer, or each provider can have its own return address. An answer that does not match is refused.'))
q(TX('Each renewal replaces the ticket. What does the last line mean?','''
10:00  ticket 7 used, gives ticket 8
10:30  ticket 8 used, gives ticket 9
10:31  ticket 7 used again
''',['Two holders: cancel the whole chain','A slow network: accept the ticket 7','A normal renewal: give the ticket 10','A clock error: wait for the ticket 9'],'Ticket 7 should no longer exist for anyone. The server does not know who is the thief, so everyone logs in again. The honest person loses a minute.'),
  Q('Customers are disconnected at random since the renewal tickets are used once. They often have two tabs open. What is the probable cause?',['Both tabs renew with the same ticket','The thief is using the tickets of them all','The tickets are too long for the browser','The customers type the wrong password'],'The second tab presents a ticket already replaced, and the alarm goes off. Let one tab renew for the others, or tolerate a repeat within a few seconds, knowing that it slightly weakens the detection.'))
q(Q('A puzzle "I am not a robot" is placed on the login page. What can we reasonably expect from it?',['Attacks cost more, without stopping','Robots can no longer reach the page','Stolen passwords are not valid any more','Honest visitors will not even notice it'],'Programs and paid people solve them. It is a brake among others. Also count the honest people who give up, and offer an accessible alternative.'),
  Q('How do you know whether the puzzle is worth its place?',['Compare thefts and lost logins, with and without','Count how many puzzles have been solved so far','Ask the supplier how good it believes itself to be','Look at whether the images are difficult enough'],'A number of solved puzzles says nothing about who solved them. What counts is what falls, attacks that succeed, and what it costs in visitors.'))
q(Q('Which event deserves a message to the owner of the account?',['A second factor has just been withdrawn','The person has just read their own order','The person logged in as they do every day','The page was displayed in another language'],'It is rare and serious, and the owner can say "not me". If each login gives a message, nobody reads the one that counts.'),
  Q('In an alert "new device", which sentence helps without imitating a trap?',['Go to your account from the app or the site','Type your password here to cancel the login','Answer this message with your present code','Download the attached tool to clean the PC'],'The alert must not teach people to type a password after a link received. Say where to go, and which session to close.'))
q(Q('1,000,000 logins, of which 1,000 attacks. The detector spots 95% of the attacks and wrongly accuses 1% of the others. Among those accused, what share are attacks?',['About 9%','About 95%','About 50%','About 99%'],'950 attacks found, 9,990 honest people accused: 950 / 10,940 is about 8.7%. The rarity of attacks makes the difference, not the quality of the tool.'),
  Q('A detector accuses some logins. One in ten of them is an attack, against one in a thousand among all logins. What do you do with an accusation?',['Ask for one more proof, without closing','Close the account at once, out of caution','Ignore it, as it is wrong most of the time','Publish the list of the people it accuses'],'The accusation is worth something: the risk there is a hundred times the average. A second proof sorts them out: the honest pass, most of the thieves do not.'))
ok(950/(950+9990),.0868,.0002);ok((950/10940)/(1000/1e6),86.8,.1)
q(Q('Which password rule follows the NIST guide published in 2025?',['Refuse those that are known to have leaked','Impose a capital, a figure and a symbol','Impose a new password every three months','Forbid pasting from a password manager'],'It asks for a comparison with a list of common or leaked passwords, and rejects imposed mixtures and regular changes without a reason. Managers must be allowed.'),
  Q('According to the same NIST guide, what minimum length must a service require for a password used alone, without a second factor?',['15 characters','8 characters','6 characters','12 characters'],'15 when it is the only proof, and at least 8 when it is only one part of a login with several factors. It is an American guide: other references, such as the CNIL in France, set their own rules.'))

case('The night of the 40,000 failures',
 TC('At 7:00, you discover the night of an online shop:','''
failures            40,000
accounts tried      39,500
successes from the
 same machines          310
orders since then       12
''',[
  S('Which figure matters the most?',['310: these accounts are open to them','40,000: it is the size of the attack','39,500: all of them must be blocked','12: the others have not been touched'],'The failures failed. 310 people reuse a password that has leaked elsewhere, and somebody now knows it.'),
  S('What do you do for these 310 accounts?',['End sessions, demand a reset, warn them','Delete the accounts, to be on the safe side','Watch them for one week, without a word','Change their password, and email it to them'],'The session closes the door to those already inside, the reset makes the password useless. Tell them to change it elsewhere as well. Never send a password by email.'),
  S('And the 12 orders?',['Hold them, and check with the customers','Send them, as they have been paid already','Cancel all of the orders placed last night','Send them, but ask for a signature on arrival'],'Among them, there may be real ones. Holding costs a day, sending costs the goods. A new delivery address is a strong clue.')],
 'The successes are the incident. The failures are the noise around it.'),
 TC('At 7:00, another shop discovers its night:','''
failures            40,000
accounts tried           3
successes                0
accounts locked          3
owners              the 3 directors
''',[
  S('What is different here?',['Three people are targeted, not a list','The passwords come from another website','The attack is weaker, with 3 accounts','The shop is attacked by its customers'],'13,000 tries on each account: somebody chose them. No success is seen, but it is worth looking at their mailboxes and at their other accesses.'),
  S('The accounts are locked. Who is bothered?',['The directors, who can no longer work','The attacker, who has to start again','Nobody: locking is a good protection','The customers, who cannot order now'],'The lock stopped guessing, and also those who work. Perhaps it was the aim. A passkey would make this guessing useless.'),
  S('What do you propose for these three accounts?',['Passkeys, without a password to guess','A password changed on every Monday','Account names that nobody can know','An unlocking by simple phone call'],'If no password is accepted, 40,000 tries lead nowhere. A discreet name helps a little. Unlocking by phone would open another door.')],
 'Look at how many accounts are aimed at, not only at the number of failures.'))

case('The strongest door and the other one',
 TC('A site for savings has just added passkeys. The entrances to an account:','''
1  passkey
2  password + code by SMS
3  "lost everything": email + date of
   birth, immediate access
''',[
  S('Which entrance will an attacker choose?',['Number 3, the easiest of the three','Number 1, as it is the most recent','Number 2, as it is the best known','All three, one after the other'],'A mailbox is often protected by a reused password, and a date of birth is not a secret. The passkey changed nothing for this path.'),
  S('How do you repair number 3 without abandoning people?',['Backup codes, then a delay with alerts','A second question about the first school','A phone call that asks for the birth date','The removal of any kind of recovery at all'],'Those who prepared codes come back quickly. The others wait a few days, during which the owner is warned by all the known channels. Withdrawals stay frozen.'),
  S('And number 2, for those who have a passkey?',['Close it, or slow it down and report it','Leave it: nobody will think of using it','Display it first, since it is the simplest','Add a third code, also sent by SMS'],'A false page will send people there. As long as this path is as fast as the other, the passkey is only a comfort.')],
 'An account is worth its weakest entrance.'),
 TC('A forum about gardening, without payments or private messages. The entrances:','''
1  password (15 characters or more,
   checked against leaked lists)
2  "forgot it": link by email,
   valid 20 minutes, used once
''',[
  S('Must passkeys be imposed?',['Offer them, without making them compulsory','Yes: without them, the site is negligent','No: passkeys are reserved for the banks','Yes, and the emails have to be abandoned'],'The stake is modest: a nickname and messages about tomatoes. The effort asked of people should follow the stake. The moderators can have stricter rules.'),
  S('What is the weak point of number 2?',['It depends on the safety of the mailbox','The 20 minutes are too short for everyone','A link used once can be used again later','A link is easier to guess than a password'],'It is an accepted choice here: whoever holds the mailbox holds the account. For the forum it is reasonable, for savings it would not be.'),
  S('The forum adds a market between members, with payments. What do you do?',['Review the entrances: the stake changed','Nothing: the entrances have not changed','Close the forum, as payments are too risky','Shorten the link to 5 minutes, and go on'],'An account now has a value in money. The same entrances become too weak for sellers. The analysis follows the function.')],
 'The right level depends on what the account gives access to.'))

case('It was the real page',
 TC('An accountant received a call from "IT support", then this happened:','''
09:02  she opens the official login
       page (address checked)
09:03  she types the code GKTR, given
       by the caller
09:03  she logs in with her passkey
09:05  her files are read from an
       unknown server
''',[
  S('How was the account opened?',['She approved a device of the attacker','Her passkey was copied during the call','The official page had been imitated well','The unknown server guessed her password'],'The code GKTR came from a connection started by the caller. The page was real, the passkey too: she signed for another device.'),
  S('Why did the passkey not protect her?',['It proves who she is, not what she approves','It was too old, and ought to be renewed first','It only works if the caller is in the office','It had been replaced by a code of four letters'],'It resists false pages. Here the page was true, and the request was false. Each protection has its own field.'),
  S('Which measure would have prevented this attack?',['Closing the login by code where not needed','A longer code, with eight letters, not four','A second passkey, kept in another drawer','A reminder to check the address of the page'],'Computers do not need this path, made for devices without a keyboard. She had checked the address: more reminders of this kind would have changed nothing.')],
 'Ask yourself what you are approving, and for which device.'),
 TC('A salesman received an email, then this happened:','''
14:10  he opens examp1e-login.com
14:11  passkey: not offered by browser
14:12  the page says "use password
       and code of your app"
14:13  he types both of them
14:13  session opened from abroad
''',[
  S('Which sign should have stopped him?',['His passkey was not offered as usual','The page was displayed during the afternoon','The code of the application had six digits','The email had been received by his company'],'The browser had recognized that it was not the right address. A passkey that disappears without a reason is an alarm.'),
  S('Why was the code of his application accepted?',['It was passed on at once to the true site','It had been guessed by the foreign server','It remains valid for the rest of the day','It was the same as the one of yesterday'],'The page played the messenger. Codes typed by hand do not know on which address they are typed.'),
  S('What do you change on the side of the company?',['Accounts with a passkey accept nothing else','The code of the application gets 8 digits','The password has to be changed every week','The emails from outside are all refused'],'As long as the old way exists, the page can ask for it. Recovery then needs care, as it becomes the next target.')],
 'The browser had said no. The site should have done the same.'))

case('Whose account is it?',
 JC('A site adds "Continue with X". The code that finds the account:','''
const accounts = [{ id: 1,
  email: "ana@example.com",
  confirmed: false, pass: "thief" }]
function enter(x) {
  let a = accounts.find(
    a => a.email === x.email)
  if (!a) accounts.push(a = { id: 2 })
  a.sub = x.sub
  return a
}
const a = enter({ sub: "x-88",
  email: "ana@example.com" })
console.log(a.id, a.pass)
''',[
  S('Ana arrives with X for the first time. What does it print?',['1 thief','2 undefined','2 thief','1 undefined'],'The account created earlier by somebody else is found by its email, and Ana is placed in it. The password of the thief still works.'),
  S('Which detail should have prevented the joining?',['confirmed is false: nobody proved it','id is 1: the first account is suspect','pass is short: it has only 5 letters','sub is missing: X has made a mistake'],'Whoever created this account never showed that the mailbox was theirs. An unconfirmed address is only a text.'),
  S('What do you do instead?',['Set the unconfirmed one aside, start clean','Join them, then send a message of welcome','Refuse Ana, since the email is already used','Ask X to choose which one is the real Ana'],'The unconfirmed account gives no right to the address. If it had been confirmed, ask for a login to it before joining the two.')],
 'Same email does not mean same person.'),
 JC('Another site looks for the account by email at each visit. Ana left her company, and her address was given to a new employee:','''
const accounts = [{ id: 1,
  email: "ana@corp.example",
  sub: "x-88", orders: 14 }]
const enter = x => accounts.find(
  a => a.email === x.email)
const a = enter({ sub: "x-95",
  email: "ana@corp.example" })
console.log(a?.orders)
''',[
  S('The new Ana logs in for the first time. What does it print?',['14','undefined','0','An error on orders'],'She sees the 14 orders of the former one. The provider X did its work: it says "sub x-95", which nobody looks at.'),
  S('What should the search use?',['The provider and its identifier, sub','The email and the first name together','The email, but written in small letters','The number of orders and the password'],'sub is made for this: unique at this provider, never given to another person. The email serves to write, not to recognize.'),
  S('How do you treat an email already known, with a new sub?',['As a stranger, until there is a proof','As the same person, who changed phones','As an attacker, whose access is closed','As an error, to be corrected by hand'],'It may be a legitimate new employee, or somebody who changed account. A proof of the old account, or a check by support, settles it.')],
 'An address can change hands. An identifier should not.'))
js('compte joint',X[-1]['code']['src'],'1 thief');js('adresse réattribuée',X[-1]['variants'][0]['code']['src'],'14')

case('Must we block?',
 TC('An online bank tests a detector of suspicious logins for one month, without acting:','''
logins                 1,000,000
real attacks (found
 later)                      500
accused by the tool       10,400
attacks among them           400
''',[
  S('Among 100 accused people, how many are attackers?',['About 4','About 80','About 40','About 96'],'400 / 10,400 is 3.8%. The tool finds 400 attacks out of 500, that is 80%: this is another figure, often announced instead of the first.'),
  S('The supplier proposes: "block the 10,400". What do you answer?',['No: 10,000 honest customers would suffer','Yes: 80% of attacks would be stopped at once','No: a tool that errs is of no use at all','Yes, but only on weekdays, not on Sundays'],'25 honest people blocked for each thief. But the tool concentrates the risk very well: it deserves a softer reaction.'),
  S('Which reaction do you propose?',['A second proof before transfers, for them','A letter to each of the 10,400 customers','A longer wait on the page for everybody','A list of the accused sent to the police'],'10,400 people get one more step, only if they send money. Then measure: thefts avoided, transfers abandoned, calls to support.')],
 'A good detector tells where to look, not whom to condemn.'),
 TC('An online bank tests a rule for one month, without acting: "new phone, new recipient, more than 5,000 euros, within the hour". The figures:','''
transfers              200,000
real frauds                 90
caught by the rule         120
frauds among them           60
''',[
  S('Among those caught, what share are frauds?',['50%','67%','30%','6%'],'60 / 120. One in two is high for so rare a fraud. It finds 60 frauds out of 90, about 67%, and lets 30 pass.'),
  S('May the transfer be held?',['Yes, a few hours, with a call to check','No: one half of the people are honest','Yes, for ever, and the account is closed','No: a rule must never touch the money'],'60 honest people wait a little, 60 thefts of more than 5,000 euros are stopped. Holding is not refusing, and the person knows why.'),
  S('What do you watch in the following months?',['Frauds that pass just under the rule','The number of new phones on the market','The total number of transfers per month','The number of rules written by the team'],'If the thieves learn the threshold, they will send 4,900. Keep some rules secret, vary them, and look at the 30 that pass.')],
 'The more often an accusation is right, the more it can justify.'))
ok(400/10400,.0385,.0005);ok(10000/400,25)

case('The account given back',
 TC('The account of a customer was stolen on Tuesday. She recovers it with a new password. The next day, it starts again. The state of the account:','''
password          changed yesterday
sessions          4 (2 unknown)
passkeys          2 (1 added Tuesday)
recovery email    changed on Tuesday
''',[
  S('Why does it start again?',['The thief still has three other ways in','The new password was guessed in one night','The customer has kept the same computer','The site has restored the old password'],'Open sessions, a passkey of their own, and the recovery address. The password was only one door out of four.'),
  S('In what order do you act?',['Check who she is, close all, then rebuild','Change the password once again, and wait','Delete the account and all of its orders','Ask the thief to prove who they are first'],'First make sure that you are talking to the owner, with a proof older than Tuesday. Then sessions, passkey and address are withdrawn together.'),
  S('Which proof of the owner do you trust the most?',['A backup code given before the theft','The recovery email, changed on Tuesday','The unknown passkey, added on Tuesday','A message sent from the open session'],'Anything added since Tuesday may come from the thief. What dates from before is more reliable, without being perfect.')],
 'Repairing an account means closing every way in at the same time.'),
 TC('Another customer reports: "I received an alert, but it was not me." The alert and the account:','''
alert         new device, 03:12
second proof  asked, not given
sessions      1 (her phone)
changes       none
password      correct at 03:12
''',[
  S('What happened at 03:12?',['Someone knows the password, and was stopped','Someone read the account for a whole night','Someone withdrew the second proof at 03:12','Nothing: it is an error of the alert system'],'The password was right, the second proof did not come. The protection held, but one of the two locks is open.'),
  S('What do you advise her?',['Change the password, here and elsewhere','Withdraw the second proof, now useless','Close the account, as it was taken over','Wait: she will see if it happens again'],'It is known to somebody, probably from another site. Wherever it serves, it is to be replaced. The second proof has just shown its worth.'),
  S('And for the site, what does this alert teach?',['See if other accounts had the same night','Stop the alerts, since they worry people','Ask for the second proof one time in two','Send the alert only during working hours'],'One right password at 3 am is perhaps a line in a long list. Look for the same machine, and for accounts without a second proof.')],
 'Not every alert is a theft: read what was reached, and what was not.'))
if __name__=='__main__':
    fin('sec-login-1','Accounts under attack','Expert level: stolen passwords, robots, recovery, pages that relay, passkeys and their limits, stolen sessions, joined accounts and the cost of blocking honest people')
