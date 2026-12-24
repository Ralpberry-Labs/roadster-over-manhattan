# The parody small talk. Comic impressions, played broad: the way of talking is spoofed (pauses, ums, sales patter), but the voices are blends of stock computer voices. No recording of either man is used and nothing is tuned to pass for him.
# who, film shot, seconds into it, how to play it, line
TALK=[
('J','liberty',1.0,'cheerful, suspicious','You said... we were getting lunch.'),
('E','liberty',3.2,'deadpan, halting, mumbling','I mean, we... we are. It\'s, um... [pause] it\'s above lunch.'),
('J','tower',.6,'nervous but upbeat, laughing','Okay! Okay. Is there an airbag?'),
('E','tower',3.0,'deadpan','There\'s, uh... there\'s air. [chuckling] And I brought a bag.'),
('J','bridge',2.2,'big keynote showman, building up','This is amazing. This is amazing! When can people buy it?'),
('E','soho',.6,'confident, flat','Next year. [pause] Um... definitely next year.'),
('J','soho',3.8,'teasing, delighted','You said that last year!'),
('E','arch',.8,'thoughtful, halting','Well, it was... it was true then, and, um... it\'s, it\'s still true.'),
('J','elon',.2,'proud, playful','How many of my chips are in this thing?'),
('E','jensen',.2,'flat, long hesitation','Um... [pause] all of them.'),
('J','roofs',.2,'gleeful salesman','You see? The more you fly... the more you save!'),
('E','roofs',3.6,'dry','That\'s... that\'s not how money works.'),
('J','flatiron',1.6,'laughing, warm','It is exactly how money works!'),
('E','empire',.8,'quietly amazed','You know, it\'s, um... it\'s kind of beautiful, from up here.'),
('J','chrysler',.4,'sincere and warm','It is. Everybody down there, building something.'),
('J','finale',.6,'suddenly careful','So... how do we land?'),
('E','finale',2.8,'it slowly dawns on him','Huh.'),
]
REF={'E':"Okay, so, um... the car flies. That was, uh, that was the easy part. The hard part was the cup holders. Nobody, um... nobody talks about the cup holders.",
'J':"Look at this! Look at this view! This is incredible! Everybody told me, don't get in the car. And I said, how can I not get in the car? It's a flying car!"}
# stock Kokoro voices and how much of each, reading speed
BLEND={'E':([('am_michael',.55),('bm_lewis',.30),('am_eric',.15)],.88),
'J':([('am_puck',.45),('am_santa',.30),('am_fenrir',.25)],1.05)}
