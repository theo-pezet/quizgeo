from jslib import *
card('slow-visitors-count','Slow visitors count','An average can be pleasant while one visitor in five waits 8 seconds. Rank the visits from the fastest to the slowest and read the 75th percentile: three visits out of four do at least as well. Then look beyond it, by type of phone and by country, to see who is left behind.','Average 2.4 s, 75th percentile 4.1 s: the site is not "fast".','Reading a ranked position in the visits instead of a mean that hides the worst.')
card('visitors-who-changed','Visitors who changed','A global figure can worsen while each group improves: it is enough for phones, which are slower, to become more numerous. Before accusing the last release, compare like with like: same device, same country, same page. A campaign changes the visitors before it changes the site.','More visits from phones: the total goes up, every line goes down.','Checking the make-up of the audience before explaining a movement in a total.')
card('lab-for-the-cause','Lab for the cause','A simulated test repeats the same visit: ideal for finding a cause and comparing two versions. It does not know the real phones, the logged-in pages, the clicks after five minutes. The figures of visitors say whether there is a problem, and for whom; the simulation helps to explain it.','Score of 98, and customers who wait at each click.','Using a repeatable test to explain, and real visits to judge.')
card('four-parts-of-the-lcp','Four parts of the LCP','Waiting for the first byte (network and server), delay before the image is requested, download, delay before it is drawn: the four add up to the LCP. Work on the largest one. Beware: shortening one can lengthen another, if the image then waits for a script or a style sheet before being drawn.','0.4 + 1.9 + 0.5 + 0.2 s: compressing the image only touches 0.5.','Cutting the wait for the main content into stages to find the dominant one.')
card('image-found-too-late','Image found too late','While it reads the HTML, the browser looks ahead for files to request. It sees an img there, but not an image named in a style sheet or created by a script: it must first download and read those. Put the main image in the HTML, or announce it with a preload.','Hero in background-image: requested after the CSS, not before.','Making the main picture visible to the browser from the first lines received.')
card('everything-is-urgent','Everything is urgent','Priorities share out a limited connection. Ten files preloaded compete with the one that matters. Reserve preload and fetchpriority="high" for one or two resources that you have seen arrive late, then measure. A font preloaded without crossorigin may be downloaded twice.','6 fonts preloaded: the main image arrives after them.','Keeping early requests for the rare files that really come too late.')
card('pixels-nobody-sees','Pixels nobody sees','A photo has two weights: the file, which travels, and the decoded image, often 4 bytes per pixel in memory. A better format reduces the first one only. Displaying 4,000 × 3,000 pixels in a box of 400 costs on both sides: give several sizes and let the browser choose.','4,000 × 3,000 × 4 bytes: 48 MB, even for a file of 300 KB.','Matching picture dimensions with their place on the screen, beyond the file format.')
card('three-parts-of-a-response','Three parts of a response','Between a click and the next image on screen: the wait before your code starts, your code, then the calculation and drawing of the new display. Each has its own repair: free the thread, shorten the work, change fewer elements. Optimizing a function of 15 ms does not repair a wait of 380.','380 ms of wait + 15 of code + 25 of display = 420 ms.','Locating what makes a click slow: before, during or after your function.')
card('answer-first-work-after','Answer first, work after','A click deserves a visible sign at once: button pressed, line added, message. Change the display, let the browser draw it, then do the heavy work in another task. The total is not shorter, but the person knows they have been heard, and does not click again.','Tick the box, let it be drawn, then filter the 5,000 rows.','Showing that the action was received before starting the long part.')
card('give-the-thread-back','Give the thread back','Cut a long job and stop regularly so that clicks can pass. An await on a value already ready is not enough: a new task is needed, with scheduler.yield() where it exists or setTimeout elsewhere. Do not stop at each item: nested timers cost at least 4 ms. Aim for slices of a few tens of ms.','10,000 stops of 4 ms: 40 seconds of waiting, for nothing.','Slicing a long calculation so that actions of the visitor fit in between.')
card('read-then-write','Read, then write','Asking for a size just after changing a style can force the browser to calculate the layout at once. In a loop that alternates the two, it starts again at each turn. Read all the sizes, then write all the changes: one calculation is enough, if no size depends on another.','500 boxes, alternating: 500 layouts. Grouped: one or two.','Grouping measurements before changes to avoid repeated layout calculations.')
card('move-without-recalculating','Move without recalculating','Changing width, top or margin can move the neighbours: the layout is calculated again at each frame. transform and opacity do not touch it, and the graphics chip can often do the work. will-change is a last resort: on hundreds of elements, it uses up memory and slows down.','Panel: transform: translateX() rather than left.','Animating with properties that leave the position of the other elements alone.')
card('place-for-latecomers','Place for latecomers','Advert, banner, image, message: what arrives late pushes what is being read, and the finger lands on the wrong button. Reserve its probable height, or lay it over the page. A jump in the half second after a click is not counted in the CLS; a visible one that arrives later can be.','min-height: 250px for the advert, even if it stays empty.','Reserving room for content that is not there yet so that nothing jumps.')
card('same-weight-other-cost','Same weight, other cost','200 KB of image and 200 KB of JavaScript travel alike. But the code must then be read, compiled and run. It runs on the thread of the clicks, and on a modest phone several times more slowly than on yours. Compressing it shortens the journey, not the work on arrival.','60 KB compressed on the network, 250 KB of code to process.','Counting the work that a file asks of the phone after its download.')
card('code-for-another-page','Code for another page','The code of the payment has no business on the home page. Cut by page, then by rare use: a chart, an editor, a map. But a file which reveals another, which reveals a third, adds a journey each time. Look at what is unused at startup, then check that the first use does not wait.','The PDF editor: loaded on opening, not with the home page.','Splitting scripts by need, without creating a chain of successive downloads.')
card('async-is-not-free','async is not free','async and defer let the page be read while an external script downloads. async runs it as soon as it is ready, defer after the reading. Neither reduces its work on the thread of the clicks. Block it to know its cost, then ask who uses it.','Chat widget: 300 ms of work per visit, opened by 1 visitor in 100.','Measuring the work done by a supplier script and not only the way it loads.')
card('old-now-fresh-next','Old now, fresh next','stale-while-revalidate lets a cache serve an expired copy at once, while it asks for a new one in the background. Once it has arrived, the next visitors benefit from it. Fine for a list of articles, dangerous for a balance or a stock. Not all browsers apply it: check the cache concerned.','max-age=60, stale-while-revalidate=300','Accepting a slightly outdated copy to avoid a wait, where the content allows it.')
card('page-that-comes-back','Page that comes back','With the Back button, the browser can bring back the complete page as it was left, with its JavaScript, without loading anything. An unload listener can prevent this: use pagehide. On return, load does not take place again: listen to pageshow to refresh what has aged.','event.persisted is true: the cart must be read again.','Benefiting from an instant return and updating what changed in the meantime.')
card('drawing-only-what-is-near','Drawing only what is near','A page of 5,000 rows is expensive to calculate even if 20 are visible. content-visibility: auto lets the browser skip distant blocks, which can still be found by a search. Give an estimated size, otherwise the scrollbar jumps. Pagination remains the simplest answer.','contain-intrinsic-size: auto 500px, for each distant section.','Skipping the rendering of distant parts while keeping an estimated height.')
card('when-to-stop','When to stop','Set the target before starting: which page, which visitors, which figure. Once three visits out of four reach it, look at the slowest ones; the next hour is often worth more elsewhere. Protect the result: a limit on the size of the code, checked at each change, and an alert on the figures of visitors.','Target 2.5 s, 1.9 obtained: watch, and move on to something else.','Deciding in advance what is enough, then guarding it against slow decline.')

q(Q('Eight visits, in seconds: 1, 1, 1, 2, 2, 3, 9, 13. The average is 4. We take as 75th percentile the first time that 75% of visits do not exceed. What does it say here?',['3 s: six visits out of eight stay within it','4 s: it is another name for the average','9 s: one looks at the seventh visit','13 s: one keeps the slowest visit'],'6 out of 8 is 75%, and the sixth visit takes 3 seconds. The average is pulled up by two visits, which deserve their own investigation. Other tools use another formula, which gives another figure on such small lists.'),
  Q('The 75th percentile is 2.3 s: "good". Which question remains?',['Who are the visits beyond it?','Why is the average not the same?','How can we get to zero seconds?','Which visits must we remove?'],'Up to one visit in four is slower, sometimes by a lot. If they are all on the same phones or in the same country, it is a problem with a face, and not bad luck.'))
q(Q('Since Monday, the average loading time has risen from 2.8 to 3.4 s. Nothing was released. What do you look at first?',['Who visited: devices, countries, pages','The code of the last release, line by line','The colors of the page on a phone','The price of a more powerful server'],'An advert shown on phones is enough to change the mix. If each group is stable, the site has not slowed down. If one group alone has moved, you know where to look.'),
  Q('Phones have gone from 4.0 to 3.8 s, computers from 2.0 to 1.9. Yet the total average rises. Is this possible?',['Yes: phones weigh more in the mix','No: one of the three figures is wrong','Yes: averages rise during each week','No: a total follows all of its parts'],'With more slow visits in the mixture, the total goes up although each group has gained. Present the groups, then the total.'))
q(Q('The simulated test, which only loads the page, gives 98 out of 100. Visitors have a poor response to clicks. Who do you believe?',['Visitors: the test did not click','The test: it is more repeatable','The test: 98 is almost the maximum','Neither: a third tool must decide'],'An ordinary loading test does not use the filters, the menu or the cart. It is not wrong: it answers another question. Reproduce the real action, on a slowed-down phone.'),
  Q('You want to know whether your correction shortens the main image. Where do you check first?',['In the lab, before and after, several times','In the figures of visitors, one hour later','On your own computer, with a full cache','In the opinion of two colleagues, by eye'],'Same conditions, only one change: that is the strength of the lab. Several runs, because each one varies. Then the visitors confirm, over days or weeks.'))
q(Q('LCP of 3 s: server 0.4, wait before the request 1.9, download 0.5, drawing 0.2. Where do you begin?',['Why the image is requested so late','A lighter and newer format for the image','A server that responds in 0.2 s','A simpler style for the drawing'],'The first byte is there after 0.4 s, and another 1.9 s pass before the image is even requested. A lighter format would gain a few tenths at best.'),
  Q('The main image is now twice as light. The download is 0.4 s shorter, decoding takes the same time, but the LCP does not move. What is the likely explanation?',['The image was waiting to be drawn anyway','The LCP does not take images into account','The new format is slower than the old one','The browser has kept the weight in memory'],'A script or a style sheet was still holding back the display. The time gained in one part has moved to the next one. Look at the four parts again after each change.'))
q(Q('The main image is in the style sheet: background-image. Why is it requested late?',['The CSS must be read to discover it','CSS images have no format or size','The browser refuses it on phones','A background is only drawn after a click'],'The look-ahead of the browser reads the HTML, not the inside of a style sheet still to come. An img in the HTML, or a preload if you must keep the background.'),
  Q('A carousel creates its first image with JavaScript. What is the best correction for the main image?',['Write the first image in the HTML','Load the carousel script twice','Add loading="lazy" to this image','Turn the five images into one file'],'It is then discovered while the HTML is read, without waiting for the script. The script takes over the existing image. With lazy, it would wait even longer.'))
q(Q('A team preloads 12 files "to go faster". The main image arrives later than before. Why?',['They share the connection with it','A page accepts 10 files at the most','The preload makes files heavier','The image needs these 12 files'],'Asking for everything early means putting nothing in front. Keep the one or two resources discovered late and useful immediately, and remove the others.'),
  JV('With this line, the font is downloaded twice. What is missing?','''
<link rel="preload" as="font"
  type="font/woff2"
  href="/title.woff2">
''',['crossorigin, even on the same site','fetchpriority="high" on the same line','media="screen" for the display','A second preload, for the CSS'],'Fonts are requested in anonymous CORS mode. The preload must do the same, otherwise the two requests do not match and the first one is wasted.'))
q(Q('A photo of 4,000 × 3,000 pixels goes from 3 MB to 300 KB with a new format. How much memory does it take once decoded in full, at 4 bytes per pixel?',['About 48 MB, as before','About 300 KB, like the file','About 4.8 MB, ten times less','About 3 MB, like the old file'],'4,000 × 3,000 × 4 bytes. The format shortens the journey, not the decoded image: for that, send fewer pixels. Browsers have their own savings, so the real figure may be lower.'),
  Q('A thumbnail of 200 × 150 pixels, on a screen with 2 pixels per point. Which is the smallest file that stays sharp?',['400 × 300 pixels','200 × 150 pixels','800 × 600 pixels','4,000 × 3,000 pixels'],'Twice in each direction. At 200 × 150 it would be a little blurred on this screen; beyond 400 × 300, the additional pixels are not seen.'))
q(Q('A click takes 420 ms: 380 before your function, 15 inside, 25 for the display. What do you do?',['Find what occupied the thread before','Rewrite the function to gain 10 ms','Change fewer elements on the page','Slow down the clicks made by the visitor'],'Your function was waiting for its turn. Another long task was running: often startup code or an external script. The profile shows its name.'),
  Q('A click: 5 ms before the function, 20 inside, 400 of layout and drawing of a list. What do you suspect?',['Thousands of elements changed at once','An external script during the loading','A request to the server, much too slow','A calculation that is too long in the code'],'The code is short, but it asks for an enormous display. Show 50 rows instead of 5,000. A request would not count here unless the screen waited for it to change.'))
q(J('nextPaint waits for the browser to have had the chance to draw. In which order does this print?','''
const nextPaint = () => new Promise(
  r => requestAnimationFrame(
    () => setTimeout(r)))
async function click() {
  console.log("message")
  await nextPaint()
  console.log("work")
}
click()
requestAnimationFrame(() =>
  console.log("frame"))
''',['message, frame, work','message, work, frame','frame, message, work','work, message, frame'],'requestAnimationFrame runs just before the drawing, and the timer in a task after it. The message can thus be displayed before the work freezes the thread.',wait=250),
  Q('Filtering takes 300 ms. The box is ticked only at the end. What do you do first?',['Let the tick be drawn, then filter','Hide the box while it is filtering','Filter at each movement of the mouse','Add a sound at the end of the filter'],'The person sees at once that their action has been received. Then shorten the 300 ms, because the following click still waits for them.'))
BUSY='var busy=ms=>{const e=performance.now()+ms;while(performance.now()<e);};'
q(J('A long job is cut into four parts. busy(50) works for 50 ms. A click arrives at the start. What does this print?','''
async function work() {
  for (let i = 0; i < 4; i++) {
    busy(50)
    await null
  }
  console.log("work")
}
// setTimeout plays the visitor
setTimeout(() => console.log("click"))
work()
''',['work, click','click, work','click','work'],'await null continues in the promise queue, before any other task. The click waits 200 ms, as if nothing had been cut. A real new task is needed.',pre=BUSY,wait=400),
  Q('10,000 items. After each one, the code waits for a nested setTimeout of 0. What do these stops cost at the least?',['About 40 seconds','About 10 seconds','About 4 seconds','Almost nothing'],'After a few levels, browsers impose 4 ms: 10,000 × 0.004. Work instead for a few tens of milliseconds, look at the clock, then stop once.'))
L1='''
for (const b of boxes) {
  const w = b.offsetWidth
  b.style.width = w + 1 + "px"
}
'''
q(JV('500 boxes, whose widths do not depend on each other. Why is this loop slow?',L1,['Each change makes the next reading costly','offsetWidth reads the file on the disk','A style can only be changed by a class','for...of is slower than for on a list'],'The change of the previous box has made the layout out of date, and offsetWidth demands an exact answer. Hence one calculation per turn.'),
  JV('500 boxes, in an array, whose widths do not depend on each other: all are read, then all are written. What is the benefit?','''
const w = boxes.map(
  b => b.offsetWidth)
boxes.forEach((b, i) => {
  b.style.width = w[i] + 1 + "px"
})
''',['A single layout serves all the readings','None: there are two loops instead of one','The boxes get a width that is less exact','The changes wait for the next visit'],'During the readings, nothing changes: the first one calculates, the others reuse. The writings are grouped, and the browser recalculates once, when it draws.'))
R='''let N=500,D=document.body,mk=()=>{D.innerHTML="";const o=[];for(let i=0;i<N;i++){const d=document.createElement("div");d.style="float:left;width:20px";d.textContent="a b c";D.append(d);o.push(d)}D.offsetWidth;return o};
let boxes=mk(),t=performance.now();for(const b of boxes){const w=b.offsetWidth;b.style.width=w+1+"px"}D.offsetWidth;const A=performance.now()-t;
boxes=mk();t=performance.now();const w=boxes.map(b=>b.offsetWidth);boxes.forEach((b,i)=>{b.style.width=w[i]+1+"px"});D.offsetWidth;const B=performance.now()-t;OUT.push(A>5*B?"plus lent":A+" "+B)'''
js('lecture/écriture alternées','','plus lent',pre='addEventListener("load",()=>{'+R+'})')
MV='''
<div id="menu" style="height:50px">
  Menu</div>
<p id="text" style="margin:0">Hi</p>
<script>
  menu.style.%s
</script>
'''
NM='document.body.style.margin=0'
TOP='Math.round(document.getElementById("text").getBoundingClientRect().top)'
q(J('The page has no margin. Where is the top edge of the paragraph, in pixels, after this script?',MV%'transform =\n    "translateY(20px)"',['50: transform moves only the menu','70: the menu pushes the text','20: the text follows the menu','0: the menu leaves the page'],'The place of the menu in the page has not changed, so nothing has to be calculated again around it. On the other hand, it may now cover the text.',want=50,expr=TOP,pre=NM),
  J('The page has no margin, and the menu grows. Where is the top edge of the paragraph now, in pixels?',MV%'height = "70px"',['70: the menu pushes the text','50: the text has its own place','20: only the difference counts','120: the two heights add up'],'The height belongs to the layout: everything that follows moves. In an animation, the browser would do this again at each frame.',want=70,expr=TOP,pre=NM))
q(J('250 pixels are reserved for an advert. It arrives, and measures 300. By how much does the text below move?','''
<div id="ad" style="min-height:250px">
</div>
<p id="text" style="margin:0">Hi</p>
<script>
  // later: the advert arrives
  ad.innerHTML =
    "<div style='height:300px'></div>"
</script>
''',['50 pixels','300 pixels','250 pixels','0 pixels'],'Without the reservation, the text would have moved by 300. Reserve the most frequent size, and look at the cost of an empty space if nothing arrives.',want=300,expr=TOP,pre=NM),
  Q('Someone opens a filter, and the results move down at once. Does this movement count in the CLS?',['No: it follows the action closely','Yes: every movement counts, without exception','No: filters are never counted','Yes, but it counts for a half'],'The 500 ms after a click are set aside, because the person has asked for a change. If the results arrive 2 seconds later and push what is visible, the movement can count.'))
q(Q('On a phone held upright, without any action by the person, a block and its movement cover 75% of the screen, and it moves down by 25% of the height. What is the score of this movement?',['About 0.19, beyond the threshold of 0.1','About 0.25, like the distance covered','About 0.75, like the surface touched','About 1.00, by adding up both of them'],'0.75 × 0.25 = 0.1875. The surface touched multiplied by the distance, which is divided by the larger side of the screen: here, the height. A single movement of this kind is enough to leave the "good" zone.'),
  Q('A tab is left open for 8 hours, with small movements from time to time. How is the CLS calculated?',['The worst burst of movements is kept','All the movements of the day are added','Only the first five seconds are counted','The average of the movements is kept'],'Movements close together form a group of 5 seconds at the most, and the worst group is kept. An application open all day is thus not punished for its duration.'))
q(Q('200 KB of image or 200 KB of JavaScript: why does the second often cost more?',['It must be read, compiled and run','It travels more slowly on the network','It cannot be compressed by a server','It is downloaded again at each click'],'The browser prepares part of it in the background, but running it occupies the thread that should respond to clicks. Decoding an image also costs, but browsers can generally do it elsewhere.'),
  Q('A script of 250 KB arrives compressed at 60 KB. How much code does the phone have to process?',['250 KB: compression helps the journey','60 KB: that is what was received','310 KB: both versions are counted','190 KB: only the difference has to be read'],'Look at both figures in the network tab: transferred, and real size. The second one gives a better idea of the work on arrival, without telling everything.'))
q(Q('70% of the code loaded on the home page is not used there. What do you do first?',['Look at which pages and uses it serves','Delete these 70% from the project today','Compress it a second time on the server','Load it with async, without cutting it'],'Unused here does not mean useless: it may serve the payment, or a rare error. Move it to the page or the action that needs it, then check that it arrives in time.'),
  Q('The code has been cut into files. The home page requests A, which requests B, which requests C. Each journey takes 100 ms. What is the danger?',['300 ms of journeys, one after the other','Three files are heavier than a single one','The browser accepts only two at a time','C will be run before A has been read'],'Each file reveals the next one. Announce B and C from the start, or group what is needed together. Cutting reduces the weight, not the number of round trips.'))
q(Q('An external chat is loaded with async. Clicks are still slow during the first seconds. Why?',['Its code then runs on the same thread','async makes the download much slower','async only works for your own domain','The chat waits for a click from a visitor'],'async frees the download, and lets the script run as soon as it is ready. The execution takes place where the clicks are handled. Block this domain in DevTools and measure again: you will have its real cost.'),
  Q('A chat slows down every page and is opened by 1 visitor in 100. The chat can wait. How do you spare the 99 others?',['A light button, the chat after a click','The chat first, and the page a little later','The chat on each page, but smaller','Two chats, to share out the work'],'99 visitors no longer pay for one. The person who clicks waits a little: show that it is opening. If sales depend on it, test it instead of guessing.'))
SW='''
Cache-Control: max-age=60,
  stale-while-revalidate=300
'''
q(JV('A shared cache applies this header. A visitor asks for the page when the copy is 2 minutes old. What do they receive?',SW,['The old copy, at once','A new one, after a wait','An error: it has expired','Nothing until 5 minutes'],'Between 60 and 360 seconds, the cache serves the old copy and asks for a new one in the background. Once it has arrived, the following visitors will have it.','text'),
  JV('A shared cache applies this header, and its copy is 10 minutes old. The server works. What does the next visitor receive?',SW,['A checked copy, after a wait','The old copy, at once','The old copy, then an error','Two copies, to be compared'],'600 seconds exceed 60 + 300: the copy can no longer be served in this way. On a page with few visits, this setting therefore helps little.','text'))
q(Q('With the Back button, the cart displays the quantity of three minutes ago. The load event did not take place. Why?',['The page came back as it was left','The browser has blocked the script','The server has sent an old page','The cart has been emptied by mistake'],'The page was kept whole in memory, with its variables. Listen to pageshow and, if event.persisted is true, read the cart again.'),
  Q('An analytics tool adds an unload listener. What can it cost?',['Instant return with the Back button','The compression of all images on the page','The security of the connection','The saved passwords of visitors'],'Some browsers give up keeping a page that listens to unload. pagehide does the same job without this effect, and is also more reliable on phones.'))
CV='''
<style>
  .far { content-visibility: auto;
    %s }
</style>
<div style="height:4000px"></div>
<div class="far" id="far">
  <div style="height:900px"></div>
</div>
'''
FAR='document.getElementById("far").offsetHeight'
q(J('This block is far below the screen, so the browser is skipping its content of 900 pixels. What height does it occupy for the moment?',CV%'contain-intrinsic-size: 500px',['500 pixels: the estimate','900 pixels: the content','0 pixels: it is hidden','4,000 pixels: the page'],'As long as the content is skipped, it is not laid out and the estimate stands in for it. On approaching, it takes 900: a good estimate avoids a jump of the scrollbar.',want=500,expr=FAR,wait=250),
  J('This block is far below the screen, so the browser is skipping its content. No size is estimated. What height does it occupy for the moment?',CV%'color: black',['0 pixels: nothing represents it','900 pixels: the content counts','500 pixels: the usual estimate','4,000 pixels: it takes the page'],'The bottom of the page then moves away as one scrolls. Give an estimate whenever you use this property.',want=0,expr=FAR,wait=250))
q(Q('For three visits out of four, the main content is at 1.9 s, clicks at 120 ms, movements at 0.02. A colleague asks for two weeks to reach 1.6 s. What do you ask?',['What would it change, and for whom?','Whether three weeks would be better','Which tool gives the highest score','Why the target is not zero seconds'],'The three thresholds are respected. A precise gain, such as a slow country that matters, may justify the work. A nicer figure does not justify it by itself.'),
  Q('The site has become fast. How do you prevent it from slowing down in small steps?',['A limit checked at each change','A big clean-up of the code every two years','A note in the welcome booklet','A ban on adding any new code'],'Each addition seems small. A limit on the weight of the code or on a repeatable test makes the choice visible at the right moment: remove, postpone, or accept in full knowledge.'))
q(Q('Three visits to the same test: 2.1, 3.4 and 2.3 s. After a change: 2.2 s, once. What do you conclude?',['Nothing yet: more runs are needed','A gain: 2.2 is better than 2.6','A loss: 2.2 is worse than 2.1','A gain, but only compared with the third run'],'The gap between two identical runs exceeds the gain that you are looking for. Alternate the two versions, about ten times each, and compare the medians.'),
  Q('Your computer opens the page in 0.8 s. What does this say about visitors?',['Little: one device, one network, once','A lot: the code is the same for all','A lot: 0.8 s is the best measurement we have','Nothing: a page is slower at night'],'Slow down the processor and the network in DevTools, and empty the cache. Better still, borrow a modest phone. If you develop on a recent machine, your setup is better than that of many visitors.'))

case('Two seconds to be found',
 JC('A travel shop. The main image appears after 3 seconds. The profile divides this time up:','''
wait for the server          0.4 s
before the image request     1.9 s
download of the image        0.5 s
before it is drawn           0.2 s
''',[
  S('Marketing proposes a lighter format. If only the download changes, what is the most that this could gain?',['0.5 s, and probably less','1.9 s, if it is very light','3.0 s, with the best format','2.4 s, with the delay before'],'The format only acts on the download. It is useful, but it is not the main subject.'),
  S('The image is named in a style sheet of 300 KB. What happens during the 1.9 seconds?',['The browser reads the CSS, then finds it','The browser draws the image, then hides it','The server prepares a copy of the image','The visitor has not scrolled down enough'],'Nothing in the HTML announced this image. The request leaves only once the style sheet has been received and read.'),
  S('What do you do?',['Put an img in the HTML, at the top','Cut the style sheet into ten files','Add loading="lazy" to the image','Place the image at the end of the page'],'It will be requested as soon as the HTML is read. If the background must stay in the CSS, a preload in the head gives a similar result.')],
 'Before making a file lighter, look at when it was requested.','text'),
 JC('A clothing shop has done its work on images. Yet the LCP does not move:','''
                      before   after
server                 0.4 s   0.4 s
before the request     0.1 s   0.1 s
download               0.9 s   0.3 s
before it is drawn     1.6 s   2.2 s
''',[
  S('Where did the 0.6 s gained on the download go?',['Into the wait before the drawing','Into the wait for the server','Into the memory of the phone','They were only a measurement error, from the start'],'3 seconds before, 3 seconds after. The image was already waiting for something else: it now waits for longer.'),
  S('An A/B test tool hides the page until it has chosen a version. What do you check?',['The LCP with this tool blocked','The number of colors in the image','The size of the logo on the page','The LCP with a second test tool'],'If the LCP falls without it, the cause is found. It is the quickest trial, and it does not require modifying the site.'),
  S('Without the tool: 1.0 s. The team needs its tests, and no longer wants to hide the page. What do you propose?',['Choose the version on the server','Hide the page for a shorter time','Test only on fast computers','Compress the image once again'],'The page arrives with its version, without hiding anything. Hiding for less time reduces the damage, and testing only fast machines would skew the results. No test in progress: no tool.')],
 'The time gained in one stage can wait in the next one. Measure the whole.','text'))
ok(.4+1.9+.5+.2,3);ok(.4+.1+.9+1.6,3);ok(.4+.1+.3+2.2,3)

case('The box that sticks',
 JC('A search in 5,000 products. At each letter, the screen freezes. Before the code: 10 ms. Code: 40 ms. Display: 450 ms.','''
input.oninput = () => {
  const found = products.filter(
    p => p.name.includes(input.value))
  list.innerHTML =
    found.map(toHtml).join("")
}
''',[
  S('A colleague wants to rewrite the filter in a faster way. What do you say?',['It is at best 40 ms out of 500','It is the right thing to begin with','It is useless: filter cannot be faster','It is better to filter on the server'],'The most expensive part comes after the code: the browser calculates and draws thousands of rows.'),
  S('Which change attacks the main part?',['Display the first 50, and a button','Wait for 2 seconds after each letter','Replace includes with startsWith','Put the filter in an async function'],'Nobody reads 5,000 rows. Fifty rows cost far less, and the number of results is still announced. Waiting for 2 seconds would make the box sluggish in another way.'),
  S('It is better, but fast typing still launches one display per letter. What do you add?',['A short pause before the display','A longer pause for longer words','A limit of three letters per search','A new page for each letter typed'],'A wait of about 150 ms without typing avoids the intermediate displays. The letter itself must appear at once: only the list waits.')],
 'First draw less, then draw less often.'),
 JC('Another page: the menu does not respond in the first seconds. Profile of a slow click:','''
wait before the function   380 ms
function that opens         15 ms
display of the menu         25 ms
''',[
  S('How long does the person wait?',['420 ms','380 ms','40 ms','15 ms'],'The three add up. The threshold for a good response is 200 ms; the page itself is judged on many clicks, not on one.'),
  S('Where is the problem?',['Another job was occupying the thread','The menu contains too many entries','The function that opens the menu is too long','The finger stayed on the button'],'The function was ready, but could not start. During loading, it is often the startup of the application or an external script.'),
  S('The profile shows a single task of 600 ms: the startup of the application. What do you do?',['Cut it up, and postpone what is not visible','Make the menu lighter, by half its entries','Show the menu as already open on arrival','Ask visitors to wait before they click'],'The charts at the bottom of the page can start later. Between the slices, the browser handles the clicks. Loading less code on this page would help even more.')],
 'Same complaint, "it sticks", and two opposite repairs. The three parts decide.','text'))
ok(380+15+25,420);ok(10+40+450,500)

case('The figures that contradict each other',
 JC('Average loading time. A release and a campaign on phones started on the same day:','''
            before        after
phones      4.0 s (50%)   3.8 s (80%)
computers   2.0 s (50%)   1.9 s (20%)
all         3.0 s         3.4 s
''',[
  S('The manager reads the last line: "The site has slowed down on all devices." What do you answer?',['Each group has gained time','Yes: 3.4 is more than 3.0','The last line is miscalculated','Campaigns slow down servers'],'0.8 × 3.8 + 0.2 × 1.9 = 3.42. The sum is right, and so is each line. It is the mixture that has changed.'),
  S('Must the release be cancelled?',['No: nothing here accuses it','Yes: the average has risen','Yes: just to see what happens','No: averages are always false'],'Phones and computers are both faster. Cancelling could lose the gain. This does not prove either that the release is the cause of it.'),
  S('What should be worked on now?',['Phones: slower, and now the majority','Computers: they are the easiest ones','The average: get it back down to 3.0','The campaign: stop it as soon as possible'],'The site works for its real visitors. The average rose for a reason that is not a defect, but it reminds us of something true: most visits are now slow.')],
 'Compare like with like, then look at who has become the most numerous.','text'),
 JC('An online bank. The simulated test only loads the home page. The two figures of visitors cover the same week:','''
simulated test, home page       98/100
visitors, response to clicks    450 ms
visitors, home page only        110 ms
''',[
  S('How do you reconcile these figures?',['The slowness is on other pages','The simulated test is broken','Visitors have bad connections at home','110 and 450 are close enough'],'The home page is good in both measurements. The 450 ms include all the pages, thus those behind the login, which the test has never opened.'),
  S('What do you look for next?',['The page and the action concerned','A test tool with a higher score','The visitors to be excluded','A faster server for the bank home page'],'Collect, with each slow click, the page and the element, without any account data. "Transfers, date filter" can be repaired; "450 ms" cannot.'),
  S('The culprit is the date filter, with 3 years of transactions. How do you verify the repair?',['Same account, same click, phone slowed down','Home page test: the score must exceed 98','An empty account, on the computer at work','A question to the colleague who repaired it'],'Reproduce the real difficulty: a lot of data and a modest device. With an empty account, everything is fast. Then watch the figures of visitors go down.')],
 'The simulation only sees what it is shown. Visitors tell you where to point it.','text'))
ok(.8*3.8+.2*1.9,3.4,.03);ok(.5*4+.5*2,3)

case('The price of a widget',
 JC('A shop adds a chat. Marketing is pleased, clicks are slower. Test on the same phone, ten runs each:','''
                    clicks (median)
with the chat               310 ms
chat blocked                170 ms
''',[
  S('What does this test show?',['With the chat, the median click is 140 ms slower','The chat has no effect: both work','The phone is much too old for a shop like this','The chat doubles the sales of the shop'],'Same device, same page, a single difference. With the usual reservation: it is this phone and this action, not all visitors.'),
  S('The supplier replies: "Our script is async, so it does not slow anything down." What do you say?',['async concerns loading, not running','They are right: the test must be wrong','async must be replaced with defer','They are right, but only on computers'],'Once it has arrived, its code runs on the same thread as the clicks. defer would change the moment, not the amount of work.'),
  S('1% of visitors open the chat. What do you propose to marketing?',['A button that loads the chat on click','The removal of the chat, from tonight','The chat only for the fastest phones','Nothing: marketing has the last word'],'The service remains and 99% of visitors no longer pay for it. If somebody thinks that the chat visible from the start sells more, a test can decide with sales figures.')],
 'A widget has an owner, a use and a cost. Put the three side by side.','text'),
 JC('The chat is loaded on click since 1 May. The team announces: "Speed brought us 12% more sales."','''
              sales      clicks
April         1,000      310 ms
May           1,120      170 ms
Note: promotion of 20% from 3 May
''',[
  S('Do these figures prove the announcement?',['No: the promotion can explain it too','Yes: both columns improve at the same time','Yes: 12% is too much to be chance','No: sales never depend on speed'],'Two changes in the same month. Speed may have helped, but these figures cannot say by how much.'),
  S('How could it have been known?',['Two groups at the same time, at random','A comparison with May of last year only','A longer promotion, to be more certain','A survey: "Do you find us faster?"'],'Half of the visitors with the old version, half with the new one, the same promotion for all. This measures the whole change, chat on click included, and not speed alone. Last year had its own promotions and its own visitors.'),
  S('What can you write honestly today?',['Clicks are faster; effect on sales unknown','Speed brings 12%, with a small reservation','The promotion explains all of the 12%','Nothing: the work was of no use to anyone'],'The gain for visitors is measured. The rest is a reasonable idea, not a result. Attributing everything to the promotion would be just as unfounded.')],
 'Making a page faster is measured. Selling more because of it must be proved.','text'))
ok(1120/1000,1.12)

case('The page kept too well',
 JC('At 9:00, a shop corrects a wrong price: 19 euros instead of 190. At noon, orders at 19 euros still arrive. The product page is sent with:','''
Cache-Control: public, max-age=86400
''',[
  S('Why do some visitors still see 19 euros?',['Their copy is valid for 24 hours','The server refuses to give the new price','Their computer is not on time','The price is written in an image'],'86,400 seconds. The browser is allowed to reuse the page without asking anything. It does nothing wrong: it was told so.'),
  S('The team purges its CDN. Is everything settled?',['No: browsers keep their own copies','Yes: the CDN is the only cache there','No: a CDN can never be purged','Yes, after a restart of the server'],'You control your CDN, not the browsers. The header corrected today will only apply to the next requests. Hence caution with long durations on an address that does not change.'),
  S('Which rule do you adopt?',['Check the price on the server when ordering','Forbid any cache on the whole of the site','A max-age of 48 hours, to be more regular','A message: "Prices may be out of date"'],'The page may be old, the order must not be. Add a short duration or no-cache on the pages, and long durations for files whose name changes with the content.')],
 'Before writing a duration, ask what an error would cost during all that time.','text'),
 JC('To speed up the "My account" page, someone changed a header. Since then, Lea has seen the name and the orders of Tom. The CDN log shows that her page came from its cache.','''
before   Cache-Control: private
after    Cache-Control: public,
           max-age=600
''',[
  S('What happened?',['The CDN gave Lea the page of Tom','Lea guessed the password of Tom','The browser of Tom sent the page','The server mixed up two databases'],'"public" allows a shared cache to keep the response. The first page received was served to the following people, for ten minutes.'),
  S('What is the very first thing to do?',['Restore the header, then purge the CDN','Look for the author of the modification','Measure how much speed was gained','Warn visitors that a delay is possible'],'Stop the leak: no new copy, and no old one served by the CDN. Browsers may keep theirs for ten minutes. Then find out who saw what: it is a leak of personal data, and the person in charge of them must be informed at once.'),
  S('How do you make this page faster without this risk?',['Shared page frame, private data apart','Cache of 60 seconds instead of 600','A cache only for the most regular customers','A name hidden with CSS in the page'],'The menu and the styles are the same for all, and can be shared. The orders are requested separately, with private or no-store. Sixty seconds of leak is still a leak.')],
 'Speed never justifies sharing what belongs to one person.','text'))

case('Enough is enough',
 JC('A museum. Target set in January: 2.5 s, 200 ms and 0.1 for three visits out of four. In June, calculated in the same way:','''
main content        1.9 s
clicks              120 ms
movements           0.02
online tickets      18% give up
''',[
  S('The developer proposes three more weeks to go down to 1.6 s. What do you say?',['The target is reached: look elsewhere','Yes: a site is never fast enough','Yes, but only if the score reaches 100','No: speed has no effect on visitors'],'Nothing says that 0.3 s less would change anything here. On the other hand, the last line of the table deserves a question.'),
  S('Where do you look first?',['At which step the 18% give up','At the weight of the logo in the page','At the speed of the museum next door','At the font used for the opening hours'],'Price, account required, card refused, or a slow step: we do not know yet. The figures by step give the place, a few observations give the reason.'),
  S('How do you keep what has been gained?',['An alert, and a limit on the code size','A new optimization week every month','A ban on photos in the exhibition pages','A screenshot of the figures from June'],'The alert sees what visitors experience, the limit stops a drift before it goes online. Both work without anyone having to remember.')],
 'Stopping is a decision: a target reached, a guard in place, and a better use of the time.','text'),
 JC('Automatic check of a change, on a news site. The limit is 200 KB of code for the article page:','''
before     172 KB
after      268 KB
reason     date library, 96 KB
used for   "3 days ago"
''',[
  S('The author says: "It is only 96 KB." What do you answer?',['It adds 56% to the code of this page','It is little: photos are a lot heavier','It is acceptable, because the text is useful','It is nothing with a good connection'],'From 172 to 268 KB is 56% more to process, on every article, for three words. Photos do not occupy the thread of the clicks in the same way.'),
  S('Which solution do you look at first?',['Intl.RelativeTimeFormat, in the browser','Raising the limit to 300 KB, to be calm','Another library, which weighs 90 KB','Loading the library twice, with async'],'It writes "3 days ago" in many languages, without a download. The number of days is still to be calculated. A platform feature is not always enough: here, it is.'),
  S('One day, a really useful feature will exceed the limit. What do you do?',['Discuss it: remove, postpone or raise','Refuse it: a limit cannot be changed','Deactivate the automatic check for that day','Cut the file in two, to get around it'],'The limit exists to provoke this conversation, with figures. Raising it can be a good decision if someone takes it and writes down why.')],
 'A limit does not decide in your place. It obliges someone to decide.','text'))
ok(96/172,.56);ok(172+96,268)
js('Intl.RelativeTimeFormat','','3 days ago',pre='console.log(new Intl.RelativeTimeFormat("en").format(-3,"day"))')
js('setTimeout imbriqué >= 4 ms','','oui',pre='(async()=>{const t=performance.now();let n=0;const f=()=>{if(++n<110)setTimeout(f,0);else OUT.push((performance.now()-t)/105>=3.9?"oui":String(performance.now()-t))};f()})()',wait=1500)
if __name__=='__main__':
    measure()
    done('js-perf-1','js-pro','Web performance and user experience','Expert level, beyond JavaScript alone: finding the cause of slowness, images, clicks, layout, external scripts, caches, and knowing when to stop','js','js-w4','web-expert')
