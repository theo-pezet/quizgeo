from csslib import *
card('extreme-contents','Extreme contents','A drawing shows the ideal case: a title of three words and a fine photo. Before saying that a component is finished, try it with nothing, a single item, two hundred, the longest name in your data and a word that cannot be cut. The real data chooses the limits, not your imagination.','SELECT name FROM products ORDER BY length(name) DESC LIMIT 5','Testing a component with the emptiest and the fullest data that it will really receive.')
card('room-for-translation','Room for translation','A short label can double in length in another language, while a long paragraph grows much less. So no fixed width around a button, a tab or a menu: let the text decide, and allow a second line. Changing the font size for one language is a patch that comes back at the next one.','"Save" becomes "Enregistrer": 4 letters, then 11.','Leaving labels free to grow, since other languages need more space for the same idea.')
card('mirrored-page','Mirrored page','In Arabic or Hebrew, the page starts from the right: menu, alignment and progress change sides. Write start and end rather than left and right, and dir="rtl" does the rest. Do not mirror everything: a logo, a clock, a phone number and the controls of a video stay as they are.','A "next" arrow turns round. A "play" arrow does not.','Reversing the direction of a layout for certain languages, except what has its own direction.')
card('text-enlarged-alone','Text enlarged alone','Some people enlarge only the text, in the settings of the browser or the phone. Sizes in px do not follow the browser setting; rem does, if html is not fixed in px. The box must then be able to grow with it. The WCAG ask that nothing be lost at 200%. Test page zoom too.','font-size: 0.875rem follows the setting. font-size: 14px ignores it.','Respecting a reader who asks for bigger letters without zooming the entire page.')
card('reflow-at-high-zoom','Reflow at high zoom','A window 1,280 px wide, zoomed to 400%, offers only 320 CSS pixels. The page must then fit without scrolling sideways, often in one column. The height is divided as well: a fixed bar can take half of the screen. Tables of data and maps may scroll in their own box.','1,280 / 4 = 320: the narrow layout is not only for phones.','Reading a page magnified four times without having to scroll in two directions.')
card('breakpoint-that-follows-text','Breakpoint that follows the text','In a media query, em refers to the text size chosen in the browser, not to the one you put on html. With 40em, someone who doubles their text gets the narrow layout earlier, with enough letters per line. With 640px, they keep three columns that have become unreadable.','40em = 640 px for most people, 1,280 px for text set at 32.','Changing layout according to how much text fits rather than according to the raw width of the screen.')
card('layout-without-a-breakpoint','Layout without a breakpoint','Some components adapt without any question about the screen: flex-wrap with a base, or a grid with auto-fit and a minimum width. They work in a column, a window or a page. Protect the minimum with min(100%, 18rem), otherwise it goes past the edge of a narrow box.','repeat(auto-fit, minmax(min(100%, 18rem), 1fr))','Letting sizes and wrapping decide the number of columns by themselves.')
card('container-that-forgets-its-content','Container that forgets its content','To be measured in width, a box must stop depending on what it contains. In a block that fills its parent, you notice nothing. But an inline-block, or an item sized by its content, collapses to zero. A size query then styles the descendants, never the box that is measured.','Put container-type on a wrapper, and style the card inside.','Why measuring a box for its children forces it to ignore their width.')
card('units-of-the-component','Units of the component','cqi is worth 1% of the width of the nearest measured ancestor (of its height, in vertical writing). A title can thus follow its card and not the screen. If no ancestor is measured, the unit silently refers to the window: the component seems right on your page, and wrong elsewhere.','font-size: clamp(1rem, 6cqi, 2rem)','Lengths relative to the place given to a block rather than to the browser window.')
card('fluid-text-and-zoom','Fluid text and zoom','A size written only in vw follows the window, and neither the reader’s setting nor, on many screens, the zoom. Always add a part in rem. Limits do not solve everything: test at 200%, and check that the text has really become larger.','4vw: no change for the reader. 1rem + 2vw: a part follows.','Making type grow with the screen without taking away the reader’s power to enlarge it.')
card('space-that-belongs-to-the-list','Space that belongs to the list','If each item carries its own margin, a missing item, or a last one, leaves a gap or a strange offset. In a flex row, gap only exists between two items that take up space. The spacing then belongs to the parent, and the item can be reused anywhere. A grid can keep a gap next to an empty column.','Three tags in a row, one with display: none: with gap, no hole.','Giving the parent, and not each child, the job of separating the elements.')
card('missing-pieces','Missing pieces','No photo, no price, no review: decide what each absence becomes. Hide the whole line, show a neutral shape, or write a word. An empty box with its padding and its border looks like a defect. :empty only helps if the element contains nothing at all, not even a space.','No review yet: "Be the first to review", rather than five gray stars.','Deciding the appearance of a component when one of its parts does not exist.')
card('image-that-does-not-arrive','Image that does not arrive','The photo is late, or never comes. Keep its place with width and height or a ratio, put a background color behind the white text, and write a useful alternative text. Test by blocking the images in the browser: the page must remain understandable, and its buttons usable.','White title on a photo: without the photo, white on white.','Planning the state of a page in which pictures are late or absent.')
card('bars-that-eat-the-screen','Bars that eat the screen','A fixed header, a cookie notice and a purchase bar can leave three lines of text on a phone held sideways, or with a strong zoom. Limit sticky bars to tall windows. scroll-padding prevents them from covering the title reached by a link; a fixed bar also needs room in the page.','@media (min-height: 30em) { header { position: sticky; top: 0 } }','Counting the height that remains once everything that stays in place has taken its share.')
card('edges-of-the-device','Edges of the device','Rounded corners, a camera or a gesture bar cover part of the screen. If the page asks to occupy it all, with viewport-fit=cover, add the safe distances env(safe-area-inset-*). Combine them with your own space by max(), so as not to end up with zero on an ordinary screen.','padding-bottom: max(1rem, env(safe-area-inset-bottom))','Keeping buttons away from the zones of a phone hidden by its shape or its gestures.')
card('page-on-paper','Page on paper','An invoice, a recipe or a ticket is still printed, or saved as PDF. Remove the menu and the fixed bars, use dark text, avoid cutting a line of a table between two sheets. By default, browsers usually do not print backgrounds: information carried by a color alone disappears.','@media print { nav { display: none } tr { break-inside: avoid } }','A version for sheets, without navigation, where nothing essential depends on a background.')
card('forced-system-colors','Forced system colors','Some people impose their own palette through the system. Your backgrounds, text colors and shadows are then replaced or removed. A button drawn only by its background or a focus ring made with box-shadow disappears. Real borders and outlines remain visible.','border: 1px solid transparent becomes visible in this mode.','Remaining usable when the browser replaces the palette of the site with the one the person chose.')
card('order-of-fallbacks','Order of fallbacks','The browser ignores a value it does not know and keeps the previous valid one: write the simple one first, the recent one after. But beware of lists of selectors: a single unknown one cancels the whole rule. @supports is for groups of lines that only make sense together.','height: 100vh; height: 100dvh;','Placing an older value before the newer one so that every browser finds one it understands.')
card('what-remains-without-it','What remains without it','For each recent feature, describe the page without it. Less pretty: no problem, use it. Unreadable, or impossible to order: a fallback is required, and must be tested. The percentage of browsers in the world matters less than that of your own visitors and what they lose.','No view transition: the page changes at once. No grid: cards on top of one another.','Judging a new feature by what people lose when their browser lacks it.')
card('spacing-chosen-by-the-reader','Spacing chosen by the reader','To read better, some people increase spacing with an extension. The WCAG ask to withstand, all together: lines at 1.5, space after paragraphs at 2, letters at 0.12, words at 0.16 times the text size. A fixed height can cut or overlap, min-height grows.','A menu with a height of 40 px: with more spacing, its second line may overflow.','Supporting looser lines and letters imposed by a visitor without cutting anything.')

q(W('A reader has doubled the text size in the browser. The page is 800 px wide. How big is the title?','''
/* simulates the reader's setting */
html { font-size: 32px }
h1   { font-size: 4vw }

<h1>Summer</h1>
''',"px(parseFloat(cs('h1','fontSize')))",['32 px','64 px','48 px','16 px'],'4% of 800, with or without the setting. The title has not moved: the reader’s request is ignored. On a real site, do not fix the size of html in px: that would replace the setting.'),
  W('A reader has doubled the text size in the browser. The page is 800 px wide. How big is the title with this formula?','''
/* simulates the reader's setting */
html { font-size: 32px }
h1   { font-size: calc(1rem + 2vw) }

<h1>Summer</h1>
''',"px(parseFloat(cs('h1','fontSize')))",['48 px','32 px','64 px','80 px'],'1rem = 32, and 2% of 800 = 16. Without the setting, it would be 16 + 16 = 32. So a part follows the reader: 32 to 48. Not yet double: test at 200%.'))
q(W('The page is 800 px wide, and the browser setting is the usual one. Is the text green?','''
html { font-size: 200% }
@media (min-width: 40em) {
  p { color: green }
}

<p>Hello</p>
''',"cs('p','color')",['Yes: 40em is worth 640 px here','No: 40em is worth 1,280 px here','No: em is forbidden in a media query','Yes: em is always worth 10 px here'],'In a media query, em starts from the setting of the browser, 16 px, and not from your rule on html. So 40 × 16 = 640, and 800 is above.',want='rgb(0, 128, 0)'),
  Q('A reader sets the text of the browser to 32 px. The window is 1,000 px wide. The three columns start at min-width: 40em. What do they see?',['The narrow layout, better for large text','Three columns, since 1,000 is above 640','Three columns, but with small letters','No layout at all, as em has changed'],'For this person, 40em is worth 1,280 px. The threshold counts the text that fits, and not the pixels. That is precisely the benefit of em here.'))
q(W('The box is only 250 px wide. How wide is the card?','''
.grid { display: grid; width: 250px;
  grid-template-columns: repeat(
    auto-fit, minmax(300px, 1fr)) }

<div class="grid">
  <div class="card">Lamp</div>
</div>
''',"w('.card')",['300 px','250 px','150 px','125 px'],'There is always at least one column, and its minimum is 300. It goes past the edge by 50 px: auto-fit reduces the number of columns, not this limit.'),
  W('The minimum has been changed. How wide is the card now?','''
.grid { display: grid; width: 250px;
  grid-template-columns: repeat(
    auto-fit, minmax(
      min(100%, 300px), 1fr)) }

<div class="grid">
  <div class="card">Lamp</div>
</div>
''',"w('.card')",['250 px','300 px','150 px','550 px'],'min() takes the smaller of 250 and 300. In a wide box, the minimum becomes 300 again. One line, and no media query.'))
q(W('The card is 500 px wide. How much padding does it receive?','''
.card { container-type: inline-size;
        width: 500px }
@container (min-width: 400px) {
  .card { padding: 20px }
}

<div class="card"><p>Lamp</p></div>
''',"cs('.card','paddingLeft')",['0px','20px','10px','40px'],'A size query looks for a measured ancestor: the card cannot be its own reference. Otherwise, the padding could change the size that made it appear.'),
  W('The rule now targets the paragraph. How much padding does the paragraph receive?','''
.card { container-type: inline-size;
        width: 500px }
@container (min-width: 400px) {
  p { padding: 20px }
}

<div class="card"><p>Lamp</p></div>
''',"cs('p','paddingLeft')",['20px','0px','10px','40px'],'The paragraph has a measured ancestor of 500 px. If the card itself must change, put container-type on a box around it.'))
q(W('This tag contained a word, and was as wide as it. How wide is it now?','''
.tag { display: inline-block;
       container-type: inline-size }

<span class="tag">New</span>
''',"w('.tag')",['0 px','30 px','800 px','16 px'],'Measured in width, it no longer looks at its content. As nothing else gives it a size, it collapses, and the word comes out of it. Measure a block that fills its parent.'),
  W('Here, both directions are measured. One line of text is 20 px tall. How tall is the card?','''
.card { container-type: size }

<div class="card">Lamp</div>
''',"h('.card')",['0 px','20 px','600 px','40 px'],'size ignores the content in height as well. Most of the time, inline-size is enough: the width is imposed by the page, and the height remains free.'))
q(W('How wide is .bar?','''
.box { width: 400px;
       container-type: inline-size }
.bar { width: 50cqi; height: 9px }

<div class="box">
  <div class="bar"></div>
</div>
''',"w('.bar')",['200 px','400 px','50 px','100 px'],'1cqi = 1% of the measured box, so 50 × 4. The same bar placed in a box of 300 px would measure 150, whatever the screen.'),
  W('Someone deletes container-type. No other ancestor is measured, and the window is 800 px wide. How wide is .bar?','''
.box { width: 400px }
.bar { width: 50cqi; height: 9px }

<div class="box">
  <div class="bar"></div>
</div>
''',"w('.bar')",['400 px','200 px','0 px','50 px'],'No measured ancestor: the unit falls back on the window, without any error. A component that uses cqi must therefore bring its own measured box.'))
q(W('The page is in Arabic. The list is 400 px wide, the box 100. How far is the box from the left edge of the list?','''
.list { width: 400px }
.box  { width: 100px;
        margin-inline-start: 30px }

<div class="list" dir="rtl">
  <div class="box">A</div>
</div>
''',"px(r('.box').left-r('.list').left)",['270 px','30 px','300 px','330 px'],'The beginning is on the right: 400 − 100 − 30. The same line gives 30 px on the left in French, without a second style sheet.',pre='.list{float:left}'),
  W('Same page in Arabic, but written with margin-left. How far is the box from the left edge of the list?','''
.list { width: 400px }
.box  { width: 100px;
        margin-left: 30px }

<div class="list" dir="rtl">
  <div class="box">A</div>
</div>
''',"px(r('.box').left-r('.list').left)",['300 px','30 px','270 px','130 px'],'The box is stuck to the right edge, and the margin is on the wrong side: it no longer separates anything. This is the most frequent defect of a site translated afterwards.',pre='.list{float:left}'))
q(W('There is plenty of room on the line. How wide is .row, with two items present?','''
.row  { display: inline-flex }
.item { width: 100px;
        margin-right: 20px }

<div class="row">
  <div class="item">One</div>
  <div class="item">Two</div>
</div>
''',"w('.row')",['240 px','220 px','200 px','260 px'],'Each item brings its 20 px, even the last one. This invisible margin shifts what follows and prevents a real centering.'),
  W('There is plenty of room on the line. How wide is this .row, with its gap?','''
.row  { display: inline-flex;
        gap: 20px }
.item { width: 100px }

<div class="row">
  <div class="item">One</div>
  <div class="item">Two</div>
</div>
''',"w('.row')",['220 px','240 px','200 px','260 px'],'gap only counts between two items. With a single item, there is none, and no :last-child exception to write.'))
q(W('The note is optional. Here, the template has left a space between the tags. How tall is it?','''
.note { padding: 20px }
.note:empty { display: none }

<div class="note"> </div>
''',"h('.note')",['40 px','0 px','20 px','60 px'],'In current browsers, a space is a content for :empty, so the box remains with its 2 × 20 px. Better: do not write the element when there is nothing to say.'),
  W('This time, nothing between the tags. How tall is the note?','''
.note { padding: 20px }
.note:empty { display: none }

<div class="note"></div>
''',"h('.note')",['0 px','40 px','20 px','60 px'],'The rule applies, but it depends on a detail of the template. A comment would not prevent it, a line break would: fragile.'))
q(W('This browser does not know the unit foo. How wide is the box?','''
.box { width: 200px;
       width: 50foo }

<div class="box">Hi</div>
''',"w('.box')",['200 px','800 px','50 px','0 px'],'The line that is not understood is ignored, and the previous one remains. This is the principle of a fallback: the simple value first, the recent one after.'),
  W('This browser does not know :new-thing. The parent of .box is 800 px wide inside. How wide is .box?','''
.box, .card:new-thing {
  width: 200px
}

<div class="box">Hi</div>
''',"w('.box')",['800 px','200 px','0 px','400 px'],'An unknown selector in an ordinary list cancels the whole rule, for .box too. Write two rules, or use :is(), which forgives.'))
q(W('A link leads to the title #care. The header stays at the top, 60 px tall. How far from the top does the title arrive?','''
header  { position: sticky; top: 0;
          height: 60px }
.before { height: 2000px }
.after  { height: 3000px }

<header>Menu</header>
<div class="before"></div>
<div id="care">Care</div>
<div class="after"></div>
''',"($('#care').scrollIntoView(),px(r('#care').top))",['0 px: hidden by the header','60 px: just under the header','120 px: well below the header','30 px: half of it is hidden'],'The browser takes the title to the edge of the window, and knows nothing about your bar. Someone who follows this link reads the second paragraph first.',want='0 px'),
  W('A link leads to the title #care, with this first line in the styles. How far from the top does the title arrive?','''
html    { scroll-padding-top: 80px }
header  { position: sticky; top: 0;
          height: 60px }
.before { height: 2000px }
.after  { height: 3000px }

<header>Menu</header>
<div class="before"></div>
<div id="care">Care</div>
<div class="after"></div>
''',"($('#care').scrollIntoView(),px(r('#care').top))",['80 px: visible, with some space','0 px: hidden by the header','60 px: stuck to the header','140 px: far under the header'],'The space reserved is taken into account by links and by the script. Write it in rem if the header grows with the text.',want='80 px'))
q(Q('A window is 1,280 px wide and 720 tall. Someone zooms to 400%. How much room does the page have, in CSS pixels?',['320 × 180','320 × 720','1,280 × 180','640 × 360'],'Both directions are divided by 4. In 180 px of height, a header of 64 and a notice of 90 leave almost nothing: this is where fixed bars hurt the most.'),
  Q('At 400% zoom, the page itself must not scroll sideways. Which element may scroll in this direction, on its own?',['A table with 9 columns to be compared','A photo of the shop, in the first section','A paragraph with a width of 600 px','A contact form with two columns'],'A table loses its meaning if its columns are separated: the WCAG accept it for this part only, as for a map. Give it its own scrolling box; the rest of the page must fit in 320 px.'))
q(Q('A button "Save" has a width of 80 px. The site is going to be translated into 6 languages. What do you do?',['Remove the width, keep some padding','Reduce the text in the long languages','Choose a shorter word in each language','Cut the end of the word with an ellipsis'],'The text gives the width, the padding gives the air. An ellipsis on an action hides what is going to happen. Test with the longest label before translation: double the length.'),
  Q('For an Arabic version, which element must not be mirrored?',['The "play" triangle of a video','The arrow that goes to the next page','The column of the main menu','The order of the steps in a form'],'This triangle represents the tape that moves forward, not the direction of reading. Also keep logos, clocks and phone numbers. The three others follow the reading.'))
q(Q('White text on a full-width photo. The photo does not load. Which line saves the text?',['background-color: #1e293b, on the block','object-fit: cover, on the picture itself','loading="lazy", on the picture itself','text-shadow: 0 0 1px white, on the text'],'A dark color under the photo gives the contrast when it is missing or still loading. Test by blocking the images. Once loaded, a light photo needs a dark veil under the text.'),
  Q('An online shop: a product has no photo. Which solution informs best?',['A neutral shape and "Photo coming soon"','A photo of another, similar product','An empty white frame, with its border','A large logo, without any other word'],'It must be clear that nothing is broken, and that nothing is hidden. Another product’s photo would mislead the customer about what they buy.'))
q(Q('A person uses the forced colors of their system. Your focus ring is made with box-shadow. What do they see?',['No ring: shadows are removed','The ring, in the colors of the site','The ring, but twice as thick as usual','A ring, only on the buttons'],'In this mode, shadows are removed and colors replaced. Use outline. If you want to hide it visually for others, a transparent outline becomes visible in this mode.'),
  Q('An invoice shows "Paid" with a green background, and "Late" with a red one, without a word. What happens on paper?',['Often, the two look the same','The browser writes the two words','Red is printed, green is not','The page refuses to be printed'],'By default, backgrounds are usually not printed, and many printers are black and white. Write the word. Color can underline information, not carry it alone.'))
q(Q('A recent feature exists in the browsers of 93% of your visitors. What do you look at first?',['What the other 7% can no longer do','Whether 93% is above the world average','Whether competitors already use it','The number of lines that it saves you'],'If the 7% lose an animation, use it today. If they can no longer pay, it is too early, or a fallback is needed. The same figure leads to two decisions.'),
  Q('For which of these uses is a fallback essential?',['A layout without which Pay is covered','A page transition of 200 ms','A shadow that follows the scroll','A gradient in a wider color space'],'Without the three others, the page is simpler, and works. Here, without the layout, the total covers the button. The effort goes where a loss prevents something.'))
q(Q('With an extension, a reader spreads lines and letters. A menu now needs 48 px, for two lines. Which rule cuts its text?',['height: 40px; overflow: hidden','min-height: 40px; padding: 8px','padding: 0.5rem; line-height: 1.2','max-width: 60ch; margin: 0 auto'],'The two others grow with the text. Here, a second line has no place, and hidden removes it. The WCAG ask that these spacings make nothing disappear.'),
  Q('On a phone, a purchase bar is fixed at the bottom, and the last line of the page stays underneath. What is the most robust repair?',['Make it sticky, last in the page','Add 63 px of margin to the last line','Reduce the height of the bar to 20 px','Hide the bar when the page is long'],'With position: sticky and bottom: 0, a bar placed last keeps its place in the flow, so nothing is covered at the end. 63 px would only suit one text size and one language.'))
q(Q('When some pages scroll and others do not, the centered content jumps by a few pixels on Windows. What is the cause?',['The scrollbar takes up space, or not','The font is different on each page','The zoom changes from page to page','The browser rounds the widths badly'],'About 15 px disappear as soon as the bar arrives, so the center moves by half. scrollbar-gutter: stable keeps the place in all cases.'),
  Q('On a phone, a button at the bottom is partly under the gesture bar. The page occupies the whole screen. You want to clear this bar, and keep at least 1rem everywhere. What do you write?',['max(1rem, env(safe-area-inset-bottom))','env(safe-area-inset-bottom), and only that','A margin of 34 px on all of the phones','100vh minus the height of the button'],'env() gives the height to avoid, and max() keeps an ordinary space where it is worth 0. 34 px would only suit certain models.'))
q(Q('Before delivering a product card, which test finds the most defects?',['The longest and the emptiest real data','The same card, on five recent phones','The example of the designer, enlarged','A thousand copies of the same product'],'Phones change the width, data changes everything: no price, a name of 90 characters, a discount of 100%. Take these cases from the database.'),
  Q('In a list, 40 products fit well. What do you test that nobody has drawn?',['0 product, then a single one','41 products, then 42 of them','The same 40, in another order','40 products, on a gray background'],'Zero deserves a sentence and a way out: "No result, remove a filter". A single one often reveals a card stretched over the whole width.'))
q(Q('On a phone, a table of prices has lost its "Delivery" column: display: none below 600 px. What do you think?',['The customer lacks what they need to decide','It is the normal way to simplify a page','The column is still read by screen readers','It only concerns the owners of old phones'],'Small does not mean less interested. Move, fold or stack the information, but do not remove it. display: none also removes it for screen readers.'),
  Q('Which content can disappear on a small screen without a loss?',['A decorative drawing beside the title','The conditions for returning a product','The link that leads to the cart','The error message under a field'],'It brings no information. For the rest, find another place. And if a content is useless on a phone, ask why it exists on a computer.'))
q(Q('A visitor of 2019 browses with an old tablet that will not be updated any more. What is a reasonable aim for a shop?',['Buy, even with a simpler page','See exactly the same page as today','Read a message asking for a new tablet','See the page without prices or buttons'],'The same service, not the same appearance. HTML and simple values work almost everywhere. Say what is supported, and base it on your own figures.'),
  Q('@supports (display: grid) surrounds 200 lines, with a complete version in floats beside it. Your visitors have all had grid for years. What do you do?',['Remove the old version, after checking','Keep both, as a precaution, for ever','Remove grid, and only keep the floats','Add a third version with flex boxes'],'Two versions to maintain, one that nobody tests. A fallback also has an end date. Check with your visitors’ figures, then delete it separately.'))

case('The button that speaks German',
 KC('A booking site opens in Germany. "Book" becomes "Jetzt buchen", and the text comes out of its button.\n\nIn the test, the text needs 96 px.','''
.btn { width: 80px; padding: 0 12px;
       box-sizing: border-box }
.txt { width: 96px }

<div class="btn">
  <div class="txt">(text)</div>
</div>
''',[
  S('How much room is there for the text in the button?',['56 px','80 px','68 px','104 px'],'80 − 2 × 12. With the English word, about 40 px, nobody had noticed that the button was almost full.'),
  S('What do you change?',['inline-block, no width: the text decides','A width of 120 px, for all the languages','A smaller text size in the German version','The word is cut, with three dots at the end'],'With display: inline-block and enough room, the button takes the size of its text plus its padding: 120 px here, another in Finnish. A plain block without a width would fill its parent. A fixed 120 px would only postpone the problem to the next language.'),
  S('How do you find the other places before the translators?',['A false language, with labels twice as long','A search for the word "Book" in the code','A visit to the site, page by page, in German','A question to the customers after the opening'],'A test language, for example "[Bööök !!!!!!]", shows in one hour what will break, and also the texts forgotten in the code. The real reading by a German speaker comes afterwards.')],
 'A width in pixels around a text is a bet on a language.',tests=[("px(r('.btn').width-24)",'56 px'),("($('.btn').style.cssText='display:inline-block;width:auto',w('.btn'))",'120 px')]),
 KC('Same site, Arabic version. The team has added dir="rtl". The text is well aligned, but the price sticks to the picture.\n\nThe card is 300 px wide.','''
.card { display: flex; width: 300px }
.pic  { width: 100px; height: 80px;
        margin-right: 16px }

<div class="card" dir="rtl">
  <div class="pic"></div>
  <div class="price">90</div>
</div>
''',[
  S('Where is the picture now, and where is its margin?',['On the right, with its margin at the edge','On the left, with its margin at the edge','On the right, with its margin by the price','On the left, with its margin by the price'],'The row has turned round by itself. margin-right has stayed on the right: it now separates the picture from the edge of the card, and not from the price.'),
  S('What is the simplest repair?',['gap: 16px on the card, no more margin','margin-left on the picture, for Arabic','dir="ltr" on the card, but not the text','Two pictures, one for each direction'],'gap has no side. margin-inline-end would also suit. A special rule for Arabic would double each correction to come.'),
  S('The card also shows a phone number and a "next" arrow. What do you check?',['The arrow turns, the number does not','The number turns, the arrow does not','Both turn, as well as the whole text','Neither one nor the other must turn'],'The arrow follows the reading. A number is still read from left to right: isolate it with dir="ltr" or <bdi>, otherwise its sign + can move. Have a person who reads Arabic check it.')],
 'dir="rtl" does nine tenths of the work, provided you have never written left or right.',tests=[("[px(300-(r('.pic').right-r('.card').left)),px(r('.pic').left-r('.price').right)].join()",'16 px,0 px')]))

case('The card in the narrow column',
 KC('The product card is perfect on the search page. Placed in the side column of an article, it overlaps.\n\nThe window is 800 px wide, the column 220.','''
.side { width: 220px }
.card { display: block }
@media (min-width: 600px) {
  .card { display: flex }
}

<div class="side">
  <div class="card">
    <div>Photo</div><div>Text</div>
  </div>
</div>
''',[
  S('Which layout does the card take in the column?',['The wide one: the window has 800 px','The narrow one: the column has 220 px','Neither one: the two rules cancel out','The wide one, but only once out of two'],'The question asked is about the window. The card has no idea of the place it was given.'),
  S('Which question should the card ask?',['How wide is the box around me?','How wide is the screen of the visitor?','Which page am I displayed on today?','Is the visitor on a phone at present?'],'A container query: container-type: inline-size on the wrapper, then @container (min-width: 400px). A class .in-sidebar would work for this column, then another for each new place.'),
  S('Where do you put container-type?',['On a wrapper around the card','On the card, which queries itself','On the body, for the whole site','On each photo and each text'],'A box cannot answer for itself. On the body, it would be the window again. The wrapper can belong to the component, so that it is never forgotten.')],
 'A component that is reused must look at its place, not at the screen.',tests=[("cs('.card','display')",'flex')]),
 KC('The team has put container-type on all the components. This morning, the filter labels have disappeared: the words are on top of one another.','''
.filters { display: flex; gap: 8px }
.label { container-type: inline-size }

<div class="filters">
  <div class="label">Size</div>
  <div class="label">Color</div>
</div>
''',[
  S('How wide is each label?',['0 px','8 px','33 px','400 px'],'The items of a flex row take the size of their content. Now, a measured box ignores its content: nothing remains.'),
  S('What do you do with these labels?',['Remove the property: they need no query','Give them a width of 60 px, to be careful','Replace inline-size by size on each one','Add overflow: hidden on the whole row'],'Nobody queries them. size would remove the height as well. A tool applied everywhere "just in case" ends up costing: here, the labels.'),
  S('Which rule do you write for the team?',['Measure a box whose parent sets its width','Measure all the boxes, except the labels','Never use container queries on this site','Measure only the boxes that contain text'],'A block, a grid cell or an item with a base: their size does not come from their content. The rule explains, so everyone can decide for the next case.')],
 'Being measured has a price: the box no longer listens to its content.',tests=[("w('.label')",'0 px')]))

case('Three lines of text',
 KC('An older reader of a newspaper: "I enlarge the page, and I can no longer read anything."\n\nWindow: 1,280 × 720. Zoom: 400%. The page has two bars that stay in place.','''
header { position: sticky; top: 0;
         height: 64px }
.offer { position: fixed; bottom: 0;
         height: 56px }

<header>The Daily</header>
<div class="offer">Subscribe</div>
''',[
  S('How much height remains to read?',['60 px','600 px','120 px','180 px'],'720 / 4 = 180, minus 64 and 56. About three lines, between two bars that never go away.'),
  S('Which condition releases the bars at the right moment?',['A minimum height, in em','A maximum width, in pixels','The name of the browser used','The age given in the account'],'@media (min-height: 30em) { header { position: sticky; top: 0 } }: the bars stay only in a tall enough window. It also helps on a phone held sideways. The width would say nothing about the height.'),
  S('The marketing team refuses to lose the subscription bar. What do you propose?',['Keep it in the flow, for short windows','Keep it fixed, but half as tall as now','Show it only after a zoom of 400%','Keep it as is, with a help page beside'],'It still exists, at its place in the page, and no longer covers the article. A reader who cannot read will certainly not subscribe: show them the screenshot.')],
 'A zoom enlarges the bars too. Count what remains, not what is displayed.'),
 KC('The newspaper now has another complaint. A reader enlarges only the text, to 32 px instead of 16. The articles are fine. The menu, on the other hand, does not change.\n\nThe page is 800 px wide.','''
/* simulates the reader's setting */
html { font-size: 32px }

.article { font-size: 1.125rem }
.menu    { font-size: 14px }

<div class="menu">Politics</div>
<div class="article">Text</div>
''',[
  S('How big are the article and the menu for this reader?',['36 px and 14 px','18 px and 14 px','36 px and 28 px','18 px and 28 px'],'1.125 × 32 = 36. The menu is written in pixels: it does not listen to the setting.'),
  S('What do you write for the menu?',['0.875rem','0.875em on each nested level','1.75vw, to follow the screen','28px, as this reader prefers'],'14 / 16 = 0.875, and it follows the setting. em would multiply at each nested level. 28px would impose on everyone the choice of one person.'),
  S('Once enlarged, the menu takes two lines, and its bar has height: 48px. What do you do?',['min-height, in place of height','overflow: hidden, on the menu','A menu always in small letters','A limit of 20 px on the text'],'The bar grows with the text. All the others take back with one hand what rem had just given.')],
 'Following the setting of the reader takes two steps: the text grows, and its box lets it.',tests=[("cs('.article','fontSize')+cs('.menu','fontSize')",'36px14px')]))

case('The shop with a single product',
 KC('A search returns only one product. On the page of 800 px, its card takes the entire width, and the photo is enormous.','''
.grid { display: grid; width: 800px;
  grid-template-columns: repeat(
    auto-fit, minmax(200px, 1fr)) }

<div class="grid">
  <div class="card">Lamp</div>
</div>
''',[
  S('How wide is the card?',['800 px','200 px','400 px','267 px'],'Four columns of 200 would fit, but auto-fit folds up the empty ones. The only card receives all the space.'),
  S('Which change keeps the empty columns, and the size that the card has in a full list?',['auto-fill, in place of auto-fit','1fr, in place of the 200 px','flex, in place of the grid','max-content, in place of 1fr'],'auto-fill keeps the empty columns: the card measures 200 px. A maximum of 300 px in minmax() would be another choice. Decide with the designer what a single result must look like.'),
  S('And for a search without any result?',['A sentence, and a way to widen it','An empty page, since it is the truth','The entire catalog, without a word','A gray card, with no name nor price'],'"No lamp under €10. Remove the price filter?" The catalog without a word would suggest that these are the results.')],
 'Zero, one, a few, many: four drawings, and often only one has been made.',tests=[("w('.card')",'800 px'),("($('.grid').style.gridTemplateColumns='repeat(auto-fill,minmax(200px,1fr))',w('.card'))",'200 px')]),
 KC('In the same shop, some products have a badge "New", others do not. The titles are no longer aligned from one card to the next.\n\nThe badge is 24 px tall. The photo above it is not shown in the code.','''
.cards { display: flex }
.card  { width: 200px }
.badge { height: 24px }

<div class="cards">
  <div class="card a">
    <div class="badge">New</div>
    <h3>Lamp</h3></div>
  <div class="card b">
    <h3>Table</h3></div>
</div>
''',[
  S('How much lower does the first title start?',['24 px','0 px','12 px','48 px'],'The badge pushes its title, and the other card has nothing to push.'),
  S('The designer wants aligned titles, without a fixed number or an empty badge. What do you propose?',['The badge on the photo, out of the flow','An empty margin of 24 px on the others','An invisible badge written "New" as well','A fixed height of 400 px on each card'],'Placed in a corner of the photo, it no longer moves anything. A hidden "New" could be read aloud by a screen reader for a product that is not new. subgrid would also align the rows.'),
  S('Tomorrow, a badge "Last items in stock" will arrive. What do you test?',['The longest badge, on the narrowest card','The new badge, on the widest screen only','The color of the badge, on a white photo','The number of badges sold in one day'],'It may cover the photo or go past the card. Set a rule now: one badge at a time, two lines at most, and which one wins.')],
 'What is optional must not carry the alignment of the rest.',tests=[("px(r('.a h3').top-r('.b h3').top)",'24 px')]))

case('The invoice on paper',
 KC('Customers print their invoices. They receive 4 pages: the menu, the cookie notice on each page, and a table cut in the middle of a line.','''
@media print {
  /* nothing yet */
}
nav     { position: sticky; top: 0 }
.cookie { position: fixed; bottom: 0 }
tr      { background: #eee }
''',[
  S('Why does the notice come back on each page?',['Fixed elements repeat on each sheet','The customer accepted it four times','The browser prints four different sites','The table contains it in each of its lines'],'On paper, "fixed" refers to the sheet, and browsers repeat it. It then covers a line of the invoice each time.'),
  S('What do you write first in @media print?',['nav, .cookie { display: none }','table, th { font-size: 6px }','body { width: 100vw }','.cookie { opacity: 0.5 }'],'Remove what is only useful on a screen. Then tr { break-inside: avoid }, and thead stays a real header, which browsers can repeat at the top of each page.'),
  S('How do you check it without wasting paper?',['The print preview, with a long invoice','A photo of the screen, enlarged on paper','The page on a phone, held upright','The number of lines in the style sheet'],'Preview in two browsers, with 3 lines and with 80. DevTools also simulates print styles, but does not show the cuts between the sheets.')],
 'Paper is a screen without scrolling, without clicks and often without colors.'),
 KC('A concert hall sells tickets as a page to print or show. A dark theme has just been added. Printed tickets are now almost unreadable: pale gray on white.','''
body   { background: #111;
         color: #ddd }
.valid { background: green;
         min-height: 1rem }

<body>
  <p>Row C, seat 14</p>
  <p class="valid"></p>
</body>
''',[
  S('Why is the text pale on white?',['The background was dropped, not the pale text','The printer has almost no more black ink','The green covers the text of the ticket','The dark theme is refused by the printers'],'By default, browsers usually leave out backgrounds. Here the light text, planned for a dark background, stayed light; some browsers darken it, do not count on it.'),
  S('Which repair is the most reliable?',['Dark text on white, in the print styles','A request to tick "Print backgrounds"','print-color-adjust: exact on the whole page','A darker gray, for the screen and the paper'],'It does not depend on the settings of the customer, and saves ink. print-color-adjust is a request for a small zone, that a browser or a person can refuse.'),
  S('The validity of the ticket is shown only by the green stripe. What do you do?',['Write "Valid", with the date and the seat','Choose a green that is a little darker','Print the green stripe twice as large','Explain the green in an email beforehand'],'The word remains in black and white, for a color-blind person and in forced colors. The security of the ticket is in the code checked at the entrance, not in its appearance.')],
 'A theme changes pairs of colors. On paper, half of the pair is missing.'))

case('Three visitors out of a hundred',
 KC('Aiko wants to use a recent property that aligns the inside of the cards. Her figures: 97% of visitors have it. The shop has 200,000 visitors per month, and 2% buy.','''
.card { display: grid;
        grid-row: span 3;
        grid-template-rows: subgrid }
''',[
  S('How many visitors do not have it, each month?',['6,000','600','3,000','60,000'],'3% of 200,000. At 2%, about 120 buyers per month: enough to look closely at what they will see.'),
  S('What does she do before deciding?',['See the page without this property','Ask the 6,000 visitors to update','Wait until the figure reaches 100%','Look for the opinion of a competitor'],'Remove the line in DevTools: this gives a good idea in one minute. An exact answer requires one of these old browsers.'),
  S('Without it, the prices are no longer aligned, but everything can be read and bought. What does she decide?',['Use it, and note what is lost','Give it up, for 3% of the visitors','Write a second page for the 3%','Hide the prices from these visitors'],'The loss is about appearance. A second page would cost for years. Writing the decision avoids having the discussion again.')],
 'The percentage says how many. Only the test says what they lose.'),
 KC('In a shop, the delivery menu is opened by a recent selector, called here :new-open-state. 97% of visitors have a browser that knows it. Without it, the menu stays closed.','''
.menu { display: none }
.menu:new-open-state {
  display: block
}
''',[
  S('What do the 3% experience?',['They cannot choose their delivery','They see a menu that is less pretty','They wait a few seconds longer','They see the menu open all the time'],'The menu is hidden by default, and what should show it does not exist for them. The order stops there.'),
  S('What do you change so that a lack does no harm?',['Visible by default, hidden if it is supported','Hidden by default, with a message of regret','Hidden for everyone, delivery by phone','Visible for the 3%, by the browser name'],'Put both rules, the one that hides and the one that shows, inside @supports selector(:new-open-state): we only hide it if we know how to show it. Detecting the name of the browser ages badly.'),
  S('No machine here has such an old browser. How do you trust your repair?',['A remote old browser, or the block disabled','The same test, but on the latest version','A second reading of the code by yourself','No test, as it concerns only 3% of people'],'Services lend old browsers. If not, disable the whole @supports block: the page then behaves as if the selector were unknown. Say that this second test is an approximation.')],
 'Same figure, opposite decision: one lost an alignment, the other a sale.'))

if __name__=='__main__':
    measure()
    done('css-robust-1','css-pro','A layout that survives real life','Expert level: real content, translation, zoom, components in any place, paper, forced colors and older browsers','css','css-w4','web-expert')
