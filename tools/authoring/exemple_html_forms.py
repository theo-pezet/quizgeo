from htmllib import *
FD="[...new FormData($('form'))].map(e=>e.join('=')).join('&')"
SUB="(n=>($('form').addEventListener('submit',e=>{e.preventDefault();n++}),%s,n))(0)"
card('question-worth-asking','Question worth asking','Each field costs time, errors and trust. For each one, ask who uses the answer, what for, and what would happen without it. "It may be useful one day" is not a use. What can be deduced or asked later does not belong in the form. Fewer personal data also means less to protect.','A newsletter: the email is enough. The birthday can wait, or never come.','Removing the fields whose answer nobody really uses.')
card('what-is-really-sent','What is really sent','Only the active fields with a name, within the form or tied to it by the form attribute, leave. An unticked box sends nothing at all, rather than "no". A disabled field disappears, a readonly field is sent. For the server, unticked and absent look the same.','Unticked newsletter: the key does not exist in the request.','Knowing which controls take part in the request and which ones are silently left out.')
card('several-ways-to-submit','Several ways to submit','A form is sent by the button, by Enter, or by a script. Listen to the submit event of the form, not to the click on the button. In a script, requestSubmit() checks the fields and triggers the event; submit() skips both. Your checks may thus be avoided without anyone wanting it.','form.submit() with an empty required field: it leaves anyway.','Listening at the right place so that no route escapes the checks before sending.')
card('message-that-repairs','Message that repairs','A good error message says what is wrong and how to correct it, with the words of the field, without blaming. "Invalid" leaves people guessing. Quote the value if it helps, give an example, keep what was typed. One rule, one message: "missing" and "wrong" are two different problems.','"Enter a date after today, such as 14 3 2027", not "Error 422".','Writing an explanation that allows someone to correct their answer at the first attempt.')
card('error-tied-to-its-field','Error tied to its field','Red under a field is only visible. Link the text with aria-describedby, and mark the field with aria-invalid="true": screen readers can then announce both on arriving in it. Remove them when the error is corrected. Color alone is not enough: add a word or an icon.','<input aria-invalid="true" aria-describedby="email-error">','Connecting a message with its input so that it is heard and not only seen.')
card('summary-at-the-top','Summary at the top','On a long form, several errors are out of view. Put a summary at the top, with a link to each field, and move the focus to it after a refusal. Same words above and near the field. Add "Error" to the title of the page if it reloads: it is the first thing announced.','"There is a problem: enter your postcode", a link to the field.','Gathering all the problems in one place, with a way to reach each one.')
card('right-moment-to-check','Right moment to check','Checking at the first letter shows "invalid email" to someone who is still typing. Waiting for the end shows ten errors at once. A reasonable compromise: check when submitting, then, for a field in error, at each correction. Help before the error is better still: the rule written under the field.','"At least 12 characters" visible from the start, not after the refusal.','Choosing when to report a problem without interrupting the person who is typing.')
card('accept-human-writing','Accept human writing','People type spaces, dashes, capital letters, a + in front of the number, or paste with a space at the end. If a program can remove them without a doubt, it must, rather than ask. Keep what was typed until the end, store a clean form, and only refuse what remains ambiguous.','"06 12-34.56 78" is understood. Do not ask to remove the spaces.','Cleaning the different ways of writing the same answer instead of refusing them.')
card('digits-that-are-not-numbers','Digits that are not numbers','A postcode, a card or a customer number is not counted: it is a text made of digits. Read as a number, it loses its first zero; the field accepts "e", changes with the mouse wheel in some browsers. Use a text field with inputmode="numeric". Reserve type="number" for real quantities.','01240 read as a number becomes 1240, and the parcel goes elsewhere.','Recognizing codes that look like quantities but must keep every character.')
card('names-as-they-are','Names as they are','Real names have an apostrophe, a space, an accent, one letter, or no family name. An address does not always have a postcode or a number. Do not check that a name "looks like a name". Ask for one full name field if you do not need the parts, and let addresses be corrected by hand.',"O'Brien, Nguyen Thi Lan, Ek, Sukarno: all of them are real.",'Avoiding rules about people and places that reality does not respect.')
card('browser-that-remembers','Browser that remembers','The exact words of autocomplete tell the browser what to put where: shipping or billing in front, new-password for a creation, current-password for a login, one-time-code for a received code. Wrong, they fill in the wrong field. Test with a real profile, and check that your script notices the filling.','autocomplete="shipping postal-code"','Using precise autocomplete words so that saved details land in the right fields.')
card('login-without-a-memory-test','Login without a memory test','Let people paste, use their password manager and see what they type. Forbidding paste pushes them to short passwords. The WCAG 2.2 ask, at level AA, that logging in does not depend solely on remembering or copying. A code cut into six boxes often breaks pasting: a single field is enough.','One field, autocomplete="one-time-code", rather than six.','Allowing tools and pasting when someone identifies themselves.')
card('two-clicks-one-order','Two clicks, one order','People click again if nothing moves. Show at once that sending is in progress and ignore the second sending. But this is only a comfort: two tabs, a slow network or a refresh go around it. The real protection is on the server, which must recognize the same order.','One key per order, the same in all tabs, accepted only once.','Preventing a repeated request from creating two records.')
card('answer-that-never-came','Answer that never came','After a cut, the browser does not know whether the server received the request. Three cases: refused, accepted, unknown. "Failed, try again" is a lie in the third one. Send the same key again, or ask for the state of the order, then say what is certain.','"We are checking whether your payment went through. Do not pay again."','Treating the silence of the server as an uncertainty and not as a failure.')
card('page-after-the-sending','Page after the sending','If the response to a POST displays the confirmation directly, refreshing offers to send everything again. Reply rather with a redirection, 303, to a page read with GET. It can be refreshed, saved and shared. It does not replace the protection against duplicates before the redirection.','POST /orders, then 303 to /orders/8127.','Redirecting once the data has been received so that refreshing is harmless.')
card('nothing-typed-is-lost','Nothing typed is lost','After a refusal by the server, give the form back filled in, with the error in its place. Exceptions: passwords and card data. If the session has expired, keep the answers, have the person log in, then come back to them. An error message is annoying, an empty form makes people leave.','20 minutes of text, session expired: draft kept, login, return.','Giving back the answers already given whatever the reason for the refusal.')
card('form-in-several-steps','Form in several steps','Cutting helps when the questions follow from the previous answers, or when the subject changes. Say where the person is, keep each step on the server, let them go back without loss, and offer a summary before sending. The Back button of the browser must do what they think it does.','Address, delivery, payment, check: 4 pages, 4 addresses.','Dividing a long questionnaire without losing the answers or the way back.')
card('file-that-does-not-pass','File that does not pass','Say the limits before choosing: types, size, number. accept filters the choice, it does not guarantee anything. Check the size in the browser to save time, then everything on the server. Show progress, allow a failed file to be sent again alone, and separate the file from the rest of the form.','Photo of 12 MB, limit of 10: say it before 3 minutes of sending.','Handling an upload that is too large, too slow or cut off without starting everything again.')
card('sending-without-a-script','Sending without a script','A form with action, method, names and a submit button, and a server that accepts it, works without any script. The script then adds comfort: live checks, sending without reloading. For what matters, start from what the browser can do alone.','Script not loaded: the order goes through, with a complete reload.','Building on normal submission first, then improving it with JavaScript.')
card('where-people-leave','Where people leave','Measure each step: reached, errors by field, abandoned. The field where people stop is not always the culprit: the delivery cost may appear just above it. Never record what is typed. Then watch five people do it: the figures say where, people say why.','40% leave at "Phone". The reason: "Why do they want it?"','Combining figures by step with observation to understand abandonment.')

q(W('Someone fills in nothing and ticks nothing. What is sent?','''
<form>
  <input name="city" value="Lyon">
  <input name="vip" value="1"
         disabled>
  <input name="news" value="yes"
         type="checkbox">
</form>
''',FD,['city=Lyon','city=Lyon&news=no','city=Lyon&vip=1','city=Lyon&vip=1&news='],'The disabled field stays, and an unticked box sends nothing: not "no", not an empty value. On the server, an absence only means "not ticked, or not shown".'),
  W('This time, the box is ticked, and the code is only readable. What is sent?','''
<form>
  <input name="code" value="A7"
         readonly>
  <input value="Lyon">
  <input name="news" checked
         type="checkbox">
</form>
''',FD,['code=A7&news=on','code=A7&news=true','news=on&city=Lyon','code=A7&Lyon&news='],'readonly is sent, unlike disabled. The field without a name disappears. And a ticked box without a value sends "on".'))
q(W('The email is empty, and go() is called. How many times does the submit event occur?','''
<form>
  <input name="email" required>
</form>
<script>
  const form = document.forms[0]
  function go() {
    form.requestSubmit()
  }
</script>
''',SUB%"go()",['0: the check stops it','1: the event comes first','2: one by check, one by sending','1, then an empty sending'],'requestSubmit() acts like a click on the button: it checks first. As the field is empty, nothing goes any further.',want=0),
  W('The email is empty, and go() is called, with submit() this time. How many times does the submit event occur?','''
<form>
  <input name="email" required>
</form>
<script>
  const form = document.forms[0]
  function go() {
    form.submit()
  }
</script>
''',SUB%"go()",['0, and the form leaves anyway','0, and the form does not leave','1, and the form leaves anyway','1, and the form does not leave'],'submit() sends without checking and without the event: your own checks do not run either. Two zeros, two opposite results.',want=0))
q(W('Someone types a space in this required field. Does the browser accept it?','''
<form>
  <input name="city" required
         value=" ">
</form>
''',"$('form').checkValidity()",['Yes: a space is a value','No: the field looks empty','Yes, but it sends nothing','No, except in a textarea'],'required only refuses an empty value. The server must remove the spaces around, then check. The browser is a help, not a control.',want=True),
  W('Someone types a@b as an email. Does the browser accept it?','''
<form>
  <input name="mail" type="email"
         value="a@b">
</form>
''',"$('form').checkValidity()",['Yes: the form is acceptable','No: ".com" is missing at the end','No: the name is far too short','Yes, but only without required'],'The check of the browser concerns the shape, without requiring a dot. The only proof that an address works is a message that is received there.',want=True))
q(W('Here is a postcode in a number field. What does the script obtain?','''
<input type="number" id="zip"
       value="01240">
<script>
  // zip.valueAsNumber
</script>
''',"$('#zip').valueAsNumber",['1240','01240','124','NaN'],'valueAsNumber drops the first zero, which value would have kept. A postcode is a text: type="text" and inputmode="numeric" give the digits on a phone, without losing anything.',want=1240),
  W('A script puts a card number with a space into a number field. What does card.value then give?','''
<input type="number" id="card">
<script>
  card.value = "4970 1234"
</script>
''',"$('#card').value",['Nothing: an empty value','4970 1234, with the space','49701234, without the space','4970, up to the space'],'What is not a number is replaced by an empty value, without a message. Pasting varies with the browser. In a text field, you would receive the spaces, and could remove them yourself.',want=''))
q(W('Has the browser accepted this postcode?','''
<form>
  <input name="zip"
         pattern="[0-9]{5}"
         value="75 001">
</form>
''',"$('form').checkValidity()",['No: the space is not in the rule','Yes: there are indeed five digits','Yes: the pattern ignores spaces','No: pattern requires required'],'The person knows their postcode, and has written it readably. The program can remove the space, so it must do so. Refusing would be asking them to work in its place.',want=False),
  W('The field is empty. Does the browser accept this form?','''
<form>
  <input name="zip"
         pattern="[0-9]{5}"
         value="">
</form>
''',"$('form').checkValidity()",['Yes: pattern ignores an empty field','No: five digits are required by it','No: an empty field always blocks','Yes, but with a warning displayed'],'pattern only looks at a value that exists. For a compulsory field, required must be added. These are two different problems, so two messages.',want=True))
q(W('The code refuses the address, then the person corrects it. Is the field accepted?','''
<input id="mail" value="a@b">
<script>
  mail.setCustomValidity("Unknown")
  mail.value = "lea@example.com"
</script>
''',"$('#mail').checkValidity()",['No: the message is still there','Yes: the value has changed','Yes: the message lasts one check','No: the new address is wrong'],'A message placed by a script stays until setCustomValidity(""). A frequent defect: the person corrects, and the form still refuses.',want=False),
  W('One line is added. Is the field accepted now?','''
<input id="mail" value="a@b">
<script>
  mail.setCustomValidity("Unknown")
  mail.value = "lea@example.com"
  mail.setCustomValidity("")
</script>
''',"$('#mail').checkValidity()",['Yes: the message has been removed','No: a refusal cannot be cancelled','No: the empty text is a message too','Yes, but the first message is shown'],'An empty text means "no error". Clear it at each change of the field, then check again. Otherwise the person remains locked up by an old error.',want=True))
q(W('A form has two buttons. The person clicks on "Publish". What is sent?','''
<form>
  <input name="t" value="Hi">
  <button name="do" value="save">
    Save</button>
  <button name="do" value="publish">
    Publish</button>
</form>
''',"[...new FormData($('form'),document.querySelectorAll('button')[1])].map(e=>e.join('=')).join('&')",['t=Hi&do=publish','t=Hi&do=save','t=Hi&do=save&do=publish','t=Hi'],'Only the button used is sent, with its name and its value. Two actions in one form thus work without a script.'),
  W('A script builds the data from the form, without saying which button. What does it obtain?','''
<form>
  <input name="t" value="Hi">
  <button name="do" value="publish">
    Publish</button>
</form>
<script>
  // new FormData(form)
</script>
''',FD,['t=Hi','t=Hi&do=publish','t=Hi&do=','do=publish'],'Without the button as a second argument, new FormData(form) does not include it. "Publish" and "Save" become identical: pass event.submitter as well.'))
q(W('The delivery address is folded away, and its group disabled. What is sent?','''
<form>
  <input name="bill" value="Lyon">
  <fieldset disabled>
    <input name="ship" value="Nice">
  </fieldset>
</form>
''',FD,['bill=Lyon','bill=Lyon&ship=Nice','bill=Lyon&ship=','ship=Nice'],'Disabling a fieldset disables what is in it, except in its first legend: no sending, no checking. Practical for a part that no longer applies.'),
  W('Here, the group is only hidden. What is sent?','''
<form>
  <input name="bill" value="Lyon">
  <fieldset style="display:none">
    <input name="ship" value="Nice">
  </fieldset>
</form>
''',FD,['bill=Lyon&ship=Nice','bill=Lyon','bill=Lyon&ship=none','ship=Nice'],'Hiding does not prevent sending. The parcel could go to an old address that nobody sees any more. Disable the group at the same time as you hide it.'))
q(W('The button is disabled at the first click. The person clicks twice. How many orders does the script send?','''
<form>
  <button type="button" id="pay">
    Pay</button>
</form>
<script>
  var sent = 0
  pay.onclick = () => {
    sent++ // one order is sent
    pay.disabled = true
  }
</script>
''',"($('form').addEventListener('submit',e=>e.preventDefault()),$('#pay').click(),$('#pay').click(),sent)",['1','2','0','As many as there are clicks'],'The second click finds a disabled button. It is good for comfort. But two tabs, or a new attempt after a cut, are not stopped: the server must protect itself.',want=1),
  Q('The button is disabled during sending. The network is cut, and the button stays gray. What is missing?',['Give it back, and say what is known','A stronger shade of gray on this button','A second button, placed just below it','A longer period of time before the click'],'Each sending ends in one of three ways: success, refusal, unknown. All three must give the hand back, with a different message for each.'))
q(Q('After "Pay", no response arrives: the network was cut. What does the browser know?',['Nothing: the payment may have worked','That the payment has been refused','That the server did not receive it','That the payment will start again'],'The cut may have taken place on the way out or on the way back. Displaying "Failed" pushes people to pay twice. Ask the server for the state of the order first.'),
  Q('How can the server recognize that a second request is the same order?',['A key created once, sent again as is','The same amount, during the same day','The same IP address, one minute apart','The same browser, with the same city'],'Two identical orders can be intended, and an IP address is shared by a whole office. The key, unique in the database, says "it is still the same attempt".'))
q(Q('After an order, the person refreshes the confirmation page, and the browser offers to send the form again. What is missing on the server?',['A redirection, 303, after the order','A bigger message of thanks on the page','A longer lifetime for the session','An error 404 at the second passage'],'The confirmation page then has its own address, read with GET. Refreshing no longer reads anything but the order already made.'),
  Q('After an order, the server redirects (303) to a confirmation page. Does this prevent all duplicate orders?',['No: two sendings can precede it','Yes: the first page no longer exists','Yes, provided that the network is fast','No, but only on the older browsers'],'Two fast clicks or two tabs send two requests before any response. The redirection deals with refreshing, the unique key with duplicates.'))
q(Q('Which message will allow the person to correct at the first attempt?',['"Enter a phone number with 10 digits"','"The value of field 4 is not valid"','"An unexpected problem has occurred"','"Wrong! Please pay more attention"'],'It names the field, says what is expected, and does not judge. Better still: accept spaces and dashes, so that this message becomes rare.'),
  Q('At login, the password is wrong. Why write "Email or password incorrect"?',['So as not to reveal who has an account','Because the server does not know which','So that the message is always short','Because both are wrong at each attempt'],'It is a compromise: less precise for the person, less useful for an attacker. Compensate with a link "Forgotten password", with the email already filled in.'))
q(Q('An error is written in red under the field. Nothing else has been added. What does a screen reader know when a person arrives in the field?',['The field, but not its error','The field and the error next to it','The error only, since it is in red','Nothing at all, until it is corrected'],'The position on the screen links nothing. aria-describedby makes the message read with the field, and aria-invalid says that there is a problem.'),
  Q('A form of 30 fields is refused, with 3 errors out of view. What do you display?',['A summary at the top, with 3 links','The first error, then the next ones','The 3 fields in red, without a text','A window which says "3 errors"'],'The focus goes to the summary, each link leads to its field. Seeing the errors one by one means three refusals instead of one.'))
q(Q('A field shows "Invalid email" at the third letter typed. You want to help before the sending, without interrupting. What rule do you choose?',['Check on leaving, then while correcting','Check at each letter, but in orange','Never check before the server does','Check after the tenth letter is typed'],'Nobody has made a mistake as long as they are typing. On the other hand, once the error is shown, seeing it disappear as soon as it is corrected is helpful. Checking at the sending is also a good choice.'),
  Q('A password must have 12 characters. When do you say so?',['Before typing, under the field','After the first refusal, in red','At the end, with all the errors','In the help, on another page'],'A known rule avoids an error. Link this text to the field with aria-describedby, so that it is also heard. And do not add rules that are of no use.'))
q(Q('A site refuses "O\'Brien" and "Ek": "2 forbidden characters", "name too short". What do you do?',['Accept any text, with a wide limit','Add the apostrophe to the list allowed','Ask these people for another spelling','Accept them, after a check by support'],'The list of real names is not finite: an accent, a space or another alphabet will come tomorrow. Protect the database with parameters and the display by escaping, not by refusing people.'),
  Q('A delivery address is unknown to your address service. What do you do?',['Warn, and let the person confirm it','Refuse: the service is always right','Replace it by the closest address','Accept without saying anything at all'],'New street, hamlet, building: services have a delay. The person sees their mistake if there is one, and is not blocked if they are right.'))
q(Q('A bank forbids pasting in the password field, "for security". What is the direct effect?',['Long passwords become painful to use','Passwords that nobody can steal any more','A faster login for the regular customers','Fewer calls to support for a lost password'],'Some people may then choose shorter ones, or reuse them. The WCAG 2.2 also ask for a login without a memory test: allowing paste is the simplest way.'),
  Q('A code received by SMS is asked for in six boxes of one digit. What do you prefer?',['One field, with one-time-code','Six boxes, with a jump between them','Six boxes, and pasting forbidden','Six lists, with the digits 0 to 9'],'A single field accepts pasting, the suggestion of the phone and correction. If the drawing demands boxes, a single field can be styled to look like them.'))
q(Q('On the billing page, the browser fills in the delivery address. What do you check first?',['The autocomplete words of the fields','The order of the fields in the page','The language chosen in the browser','The size of the fields on a phone'],'autocomplete="billing street-address" says it exactly. Without this precision, the browser guesses from the names, and often gives the same address twice.'),
  Q('On the "Create an account" page, which word helps the browser offer a strong password?',['new-password','current-password','password-strong','off'],'current-password would rather offer an existing one. off is often ignored by browsers for passwords, and helps nobody.'))
q(Q('A quote form asks for the birthday. You ask why: "Marketing may use it one day." What do you do?',['Remove it: nobody uses it today','Keep it, but as an optional field','Keep it, at the end of the form','Hide it, and fill it with today'],'It costs an answer, a doubt and a duty to protect it. Optional, it would still be read. The day a use exists, ask at the moment when it is useful to the person.'),
  Q('Which piece of information can you do without asking?',['The networks of a bank card number','The delivery address of a present','The size chosen for a pair of shoes','The email where the ticket is sent'],'The first digits usually indicate the network, sometimes two: let the person choose in this case. The three others cannot be guessed. Each question that a program can answer is one question too many.'))
q(Q('The script of the site does not load. The button "Order" does nothing. What does this say about the form?',['It depends on the script in order to exist','It is protected against the slow networks','It is waiting for the script to come back','It has already been sent without a message'],'With action, method, names and a submit button, the browser would know how to send on its own. The script would only add comfort. For an order, this difference is worth money.'),
  Q('You add sending without reloading to a form that already works. The view changes after sending. What must you give back yourself?',['Progress, errors, focus and address','The names of the fields and their order','The keyboard on phones, and its language','Nothing: fetch does it like the browser'],'The browser showed that it was loading, displayed the new page and announced it. With fetch, all this becomes your work, network errors included.'))
q(Q('An image field has accept="image/*". What does it guarantee to the server?',['Nothing: it only helps the choice','That the file is a real image','That the file is not dangerous','That the file is under 10 MB'],'One can choose "All files", or send without your page. The server checks the content, the size and the name again.'),
  Q('A file of 80 MB stops at 90%. What does a good form do?',['Resumes, or sends this file alone again','Sends the form again from the first field','Displays the figure 90% until tomorrow','Removes the file and the other answers'],'Resuming requires sending in pieces, which many storage services offer. At the very least, the text and the other files must not suffer from it.'))
q(Q('A form of 6 fields has been cut into 6 pages, "because it looks shorter". What do you look at?',['The number of people who finish','The number of pages that are seen','The beauty of each of the 6 pages','The time spent on the first page'],'More pages seen can simply mean more clicks. Compare completion, errors and total time, with visitors drawn at random between the two versions.'),
  Q('In a form of 4 steps, the person presses "Back" at step 3. What do they expect?',['Step 2, with their answers','The page before the form','Step 1, with empty fields','A warning, then step 3'],'Each step has its entry in the history, often with its address, and its answers are kept. Without these two precautions, Back can make them lose everything.'))
q(Q('In 40% of abandoned forms, "Phone" is the last field touched. Can you conclude that this field is the cause?',['Not yet: look at what surrounds it','Yes: it is the last field they saw','Yes: 40% is much more than chance','No: phones never bother anybody'],'The delivery cost is perhaps displayed just above. A trial without the field, or five people observed, would decide. The figure shows the place, not the reason.'),
  Q('To understand the errors, a colleague wants to record everything that is typed. What do you propose?',['The field and the type of error, only','Everything, but for one single week','Everything, except for the passwords','Everything, if the server is in Europe'],'"Postcode: refused, 212 times" is enough to act. The rest would contain names, addresses, or a card typed in the wrong field.'))

case('Paid twice',
 KC('A ticket office: 1% of customers are charged twice. All of them say: "Nothing was moving, so I clicked again."','''
<button id="pay">Pay</button>
<script>
  pay.onclick = async () => {
    await fetch("/pay", {
      method: "POST" })
    location = "/thanks"
  }
</script>
''',[
  S('What is there to see between the click and the answer?',['Nothing: the button does not change','A page of thanks, but too early','A message which asks to wait','A gray button, that is disabled'],'Four seconds without a sign look like a breakdown. Clicking again is a reasonable reaction.'),
  S('Which protection holds even with two tabs?',['A key per order, unique on the server','A button that turns gray at the first click','A text: "Please click only once"','A pause of 10 seconds in the script'],'The three others help or ask, in one page only. If both tabs carry the key of the same order, the database refuses the second record. A key created at each opening of the page would not protect. The payment service must receive the same key.'),
  S('The key is in place. Do you also change the button?',['Yes: "Payment in progress", at once','No: the key makes it of no use','Yes, by removing it from the page','No: it would hide the double click'],'The key avoids the double payment, not the worry. An immediate sign reduces the clicks and the doubt. Another defect of this code: it goes to /thanks even after a refusal. Check the answer, and thank only for a confirmed payment.')],
 'The server guarantees, the page reassures. Both are needed.'),
 KC('The same ticket office, after correction. In a train tunnel, Awa clicks on "Pay". After 30 seconds: "Payment failed. Try again."','''
<script type="module">
  // send, order, show: defined before
  try {
    await send(order)
  } catch {
    show("Payment failed. Try again.")
  }
</script>
''',[
  S('Is this message true?',['Not known: the answer may be lost','Yes: without an answer, no payment','Yes: the code went through catch','No: the payment always goes through'],'catch only says that something failed on the way, here the answer after 30 seconds. The server may have charged, then found no one to tell.'),
  S('What must the page do before offering anything?',['Ask for the state, with the same key','Send a new order, with a new key','Empty the cart, so as to avoid errors','Wait for 30 seconds, then say it again'],'Either the order is paid, and we show it, or it is in progress, and we ask again later, or it does not exist, and we can send it again with this key. A new key would make a second order possible.'),
  S('The network has still not returned. What do you write?',['"We do not know yet. Do not pay again."','"Payment failed. Please use another card."','"Payment accepted. Have a nice evening."','"Error 0: the server did not respond."'],'Add what will follow: "You will receive an email if the order went through", if this is really the case. Saying that we do not know is more useful than a false certainty.')],
 'There are three outcomes: yes, no, and unknown. Forgetting the third is expensive.'))

case('The form that says no',
 KC('A delivery site refuses 18% of the phone numbers typed. The rule:','''
<form>
  <input name="tel" required
         pattern="[0-9]{10}"
         value="06 12 34 56 78">
</form>
''',[
  S('Is this number, written as on a business card, accepted?',['No: spaces are not in the rule','Yes: it does contain 10 digits','Yes: the browser removes spaces','No: a number begins with a plus'],'The rule describes the storage, not the way in which people write. And the message of the browser says little: "Match the format requested".'),
  S('What do you change?',['Accept, then remove spaces and dots','Write "without spaces" above the field','Forbid the space key in this field','Add a second field, for the prefix'],'Three lines of code against 18% of refusals. Keep a + at the start: it announces the country. Asking people to do the work of the program has a cost at each order.'),
  S('"+33 6 12 34 56 78" also arrives. What do you do?',['Read it as the same number, in France','Refuse it: it has 11 digits, not 10','Cut it after the tenth of its digits','Keep the 10 first ones, and call them'],'A library of phone numbers knows these rules for each country. If a doubt remains, show the number understood and have it confirmed.')],
 'A rule that refuses the truth is a defect in the rule.',tests=[("$('form').checkValidity()",False)]),
 dict(KC('A registration for a race, with a homemade check. Refusals of the week:','''
"O'Brien"        forbidden character
"Li"             3 letters minimum
"da Silva Melo"  only one word
"Anne-Marie"     forbidden character
"asdf"           accepted
''',[
  S('What does this check do in the end?',['It stops real people, not false ones','It stops false names, with few mistakes','It stops nobody, as it is too tolerant','It stops the attacks on the database'],'Four real names refused, one invented name accepted. A form cannot recognize a name by its letters.'),
  S('A colleague is worried: "And the injections?" What do you answer?',['Parameters in the query, escaping on display','The list of forbidden letters must be longer','The apostrophe must be removed on arrival','Names must be stored as pictures instead'],'O\'Brien is not dangerous in a query with parameters. A filter on names gives a false security, and does not protect the other fields.'),
  S('What check do you keep?',['Not empty, and a wide maximum length','Two words, with a capital letter each','A list of the first names that exist','None, not even an empty field check'],'The organizer needs a text to print on the race number. If the exact name on the identity card matters, say so in the label: it is a question of explanation.')],
 'Protect the program with code, not by choosing the people.')))
X[-1]['variants'][0]['code']['lang']='text'

case('Where do they leave?',
 KC('An insurance quote. The same 2,000 people are followed from page to page:','''
page                 people
1 Vehicle             2,000
2 Driver              1,500
3 Phone and email       600
4 Price                 540
''',[
  S('On which page is the greatest part lost?',['Page 3 is not reached by 60% of page 2','Page 4 is not reached by 10% of page 3','Page 2 is not reached by 25% of page 1','All of them lose the same proportion'],'From 1,500 to 600: 900 people. They saw page 2, and left it without getting to page 3.'),
  S('The team wants to remove the phone, on page 3. What do you say?',['The big loss comes before page 3 is seen','Good idea: page 3 loses 60% of people','Good idea: nobody likes giving a number','Wait until page 3 loses even more people'],'Page 3 only loses 60 people. "Not reached" is easily read as "lost here". Look at the questions of page 2, its button, and the loading of page 3.'),
  S('Page 2 asks for the date of the licence and the number of the last contract. What do you do?',['Watch 5 people fill it in, out loud','Remove both at once, without a trial','Write these two questions in bold type','Move page 2 after the price is shown'],'Check first that page 3 loads well. Then watch: perhaps they go to look for a paper and do not come back. If this is so: "You can give it later". The figures gave the place, people will suggest the reason.')],
 'Reading a table well avoids repairing the wrong page.'),
 KC('A trial: half of the visitors see a version without the field "Company". Results after 2 days:','''
             visitors   sent
with field        210     21
without           205     26
''',[
  S('What are the two rates?',['10% and about 12.7%','21% and 26%','10% and about 26%','2.1% and about 1.3%'],'21 / 210, and 26 / 205. Five more sendings, out of about 200 people each.'),
  S('Can you conclude that the field costs sendings?',['Not yet: this gap can come from chance','Yes: 12.7 is clearly higher than 10','Yes: all fields cost sendings, always','No: the field therefore has no effect'],'With so few people, such a gap appears often without any real effect. "Not proven" does not mean "no effect" either. Decide the duration before starting, and keep to it.'),
  S('You ask everywhere: no team and no program uses this field. Do you need the end of the trial to remove it?',['No: without a use, it has no reason to be','Yes: one never removes a field without proof','Yes: the trial must be paid off in full','No: 12.7% has already proved it well'],'The trial measured the cost, but the value is zero. The question "who uses it?" was the first one to ask, and it was free.')],
 'A measurement serves to decide. Sometimes the decision was already possible.'))
for v in (X[-1],X[-1]['variants'][0]): v['code']['lang']='text'
ok(900/1500,.6);ok(26/205,.127)

case('The photo that does not arrive',
 KC('An insurance claim, with photos of the car. Many abandon. A photo taken by a recent phone weighs 12 MB, and the server refuses beyond 10.','''
<form method="post"
      enctype="multipart/form-data">
  <input type="file" name="photo"
         accept="image/*">
  <textarea name="story"></textarea>
  <button>Send</button>
</form>
''',[
  S('At 4 megabits per second, how long does it take to send 12 MB?',['24 seconds','3 seconds','48 seconds','4 minutes'],'12 × 8 / 4. In good conditions, and for one photo. All this to learn at the end that it is refused.'),
  S('What is the first thing to do?',['Check the size as soon as it is chosen','Raise the limit to 100 MB, on the server','Ask for photos of a lower quality','Say it in the conditions of the contract'],'file.size is known before sending. Better: reduce the photo in the browser, if the details needed remain visible. The server still checks.'),
  S('After a refusal, the account of the accident is empty. What do you change?',['Send the photo separately from the text','Ask people to copy their text beforehand','Limit the account to 200 letters or fewer','Put the photo before the text, in the page'],'The text, light, is saved. The photo leaves alone, with its progress and its button "Try again". Somebody who has just had an accident will not write it twice.')],
 'The file is the fragile part: it must not carry the rest away with it.'),
 KC('The photos now leave one by one. A customer sends 5. The screen shows:','''
front.jpg        sent
left.jpg         sent
right.jpg        error
plate.jpg        sent
report.heic      type refused
''',[
  S('What do you offer for right.jpg?',['"Try again", for this file only','"Start again", for the five files','"Contact us", with an error code','Nothing: 3 photos out of 5 suffice'],'The error comes perhaps from the network. The three photos already sent must not leave again, nor be counted twice.'),
  S('report.heic comes from an iPhone, and is a real photo. What is the best response?',['Accept this format, and convert it','Say "type refused", as is the rule','Ask the customer to change phones','Rename the file with .jpg at the end'],'It is a very common format on these phones. Renaming would not change the content. If conversion is impossible, say which formats are accepted and how to obtain them.'),
  S('Can the customer send the claim with 4 photos out of 5?',['Yes, if the fifth can be added later','No: a claim must always be complete','Yes, without telling them about the lack','No, unless they remove the 4 others'],'The claim has a deadline, the photo does not have the same urgency. Say clearly what is missing, and how to add it.')],
 'Five files, five results. The screen must say it, and act on each one.'))
X[-1]['variants'][0]['code']['lang']='text'

case('Forty minutes of writing',
 dict(K('A grant application. Imani writes for 40 minutes, then clicks on "Send". The site displays the login page. After logging in: an empty form.\n\nThe session lasts 30 minutes without a request to the server.',[
  S('Why was the session closed while Imani was working?',['Writing sends nothing to the server','40 minutes is forbidden for a form','Imani typed the password wrongly','The browser closes sessions itself'],'For the server, nothing has happened for 40 minutes. The activity was only in the page.'),
  S('What is the most useful correction?',['Save the draft on the server as one goes','A session of 24 hours, for all visitors','A message: "Write your text in advance"','A clock which counts down the 30 minutes'],'The answers survive the session, a breakdown and a change of computer. A longer session reduces the problem, but leaves accounts open on shared computers.'),
  S('And at the moment of sending, if the session has expired?',['Log in, then return to the answers','Refuse, with an apology and an email','Accept without knowing who is sending','Log in, then start a new application'],'The answers are put aside, linked to this person, then given back. Take care that another account that logs in on the same computer does not find them.')],
 'The security of the session and the safety of the work are two separate questions.')),
 dict(K('The site now keeps a draft. New message from support: "My colleague and I filled in the same application. My text has disappeared."\n\n- 10:00: Imani opens the application\n- 10:05: Tomas opens it too\n- 10:20: Imani saves the budget\n- 10:30: Tomas saves the summary, and the old budget with it',[
  S('What happened at 10:30?',['The old budget replaced the new one','The server lost the request of 10:20','Imani erased the text without seeing it','Tomas did not have the right to save'],'Tomas had the page of 10:05. By saving everything, even what had not been touched, Tomas put back the old value.'),
  S('Both must be able to work at the same time. Which change reduces the most conflicts here?',['Save each part, and not the whole','Save every second, the whole form','Forbid two people in one application','Keep only the text of the first one'],'Budget and summary no longer meet. For the same part, conflicts remain possible: a version number makes it possible to detect them.'),
  S('Two people change the same paragraph, and the server checks a version number. What should it do?',['It refuses the second, and shows both','It keeps the second, without a message','It keeps the longer one of the two texts','It mixes the two, one word out of two'],'The version sent is no longer the latest: the server knows it, and says so. Nothing is lost, and people choose. Silence is the worst choice.')],
 'Saving often is not enough: you also have to know over what you are saving.')))

case('When the script does not arrive',
 KC('A town hall: 2% of the requests for a birth certificate never leave. On the trace, one file is missing: app.js, blocked by the network of some companies.','''
<div>
  <input id="name">
  <button onclick="sendAll()">
    Order</button>
</div>
<script src="app.js"></script>
''',[
  S('What does the person see when they click?',['Nothing: sendAll does not exist','A message: "JavaScript is missing"','The page, reloaded without an error','The request, sent by the browser'],'An error in the console, which nobody looks at. There is no form, so nothing that the browser could send by itself.'),
  S('What is the correction that depends on nothing?',['A form, with action, method and names','A second copy of app.js, on the same site','A message asking to change networks','A longer wait for app.js to arrive'],'The browser sends, the server answers with a page. app.js then adds its comfort, when it is there.'),
  S('Must everything on the site work without a script?',['No: first of all, what is essential','Yes: each page, down to the last detail','No: nobody browses without a script','Yes, except for the forms, too complex'],'Requesting a document, yes. A map that can be explored, probably not: an address in plain text can replace it. The choice is made according to what the person loses.')],
 'Two people out of a hundred, and always the same ones.'),
 KC('The form now works without a script. With the script, it is sent by fetch. A colleague notices that the errors of the server are never shown.','''
<script type="module">
  // form, show: defined before
  form.onsubmit = async e => {
    e.preventDefault()
    await fetch(form.action, {
      method: "POST",
      body: new FormData(form) })
    show("Request sent!")
  }
</script>
''',[
  S('The server replies 422, "date missing". What does the person read?',['"Request sent!"','"Date missing"','Nothing at all','"Error 422"'],'fetch does not fail for a refusal: it has received a response. The code must look at response.ok before announcing anything.'),
  S('What must happen in this case?',['The error near the field, answers kept','A new sending, repeated until it works','A complete reload, with an empty form','The same message, with a smaller text'],'The server says which field and why, the page puts the message in the right place and moves the focus. Sending the same thing again would give the same refusal.'),
  S('How do you test this form from now on?',['Success, refusal, cut, and no script','Success, on three different browsers','The refusal only, as it was forgotten','The speed of sending, one time in ten'],'DevTools can cut the network and disable JavaScript. The four take ten minutes. The good path alone would have let this defect through again.')],
 'By preventing the work of the browser, you become responsible for it.'))
ok(12*8/4,24)
if __name__=='__main__':
    measure()
    done('html-forms-1','html-pro','Forms that lose nobody','Expert level: what is really sent, useful errors, double orders, lost answers, files, long forms and pages without a script','html','html-w3','web-expert')
