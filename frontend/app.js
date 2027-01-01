const $=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const BROKEN_IMAGE_FALLBACK='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="24" fill="#4c1d95"/><circle cx="64" cy="43" r="23" fill="#c4b5fd"/><path d="M17 128c3-31 21-49 47-49s44 18 47 49" fill="#c4b5fd"/></svg>');
document.addEventListener('error',e=>{const img=e.target;if(img instanceof HTMLImageElement&&!img.dataset.b4Fallback){img.dataset.b4Fallback='1';img.removeAttribute('srcset');img.classList.add('b4-image-fallback');img.src=BROKEN_IMAGE_FALLBACK;}},true);
const API=(window.B4_API_URL||'').replace(/\/$/,'');
// Arabic counts by the number, not one form for all: 1 سؤال واحد, 2 سؤالين,
// 3-10 أسئلة, 11+ سؤالًا.
function arCount(n,one,two,few,many){
  const v=Math.abs(Number(n)||0), last=v%100;
  if(v===1)return one;
  if(v===2)return two;
  if(last>=3&&last<=10)return v+' '+few;
  return v+' '+many;
}
const B4_THEME_MIGRATION='light-default-v3';if(localStorage.getItem('b4ThemeMigration')!==B4_THEME_MIGRATION){localStorage.setItem('b4Theme','light');localStorage.setItem('b4ThemeMigration',B4_THEME_MIGRATION)}
const COUNTRIES=[["AF","+93","Afghanistan","أفغانستان"],["AL","+355","Albania","ألبانيا"],["DZ","+213","Algeria","الجزائر"],["AS","+1684","American Samoa","ساموا الأمريكية"],["AD","+376","Andorra","أندورا"],["AO","+244","Angola","أنغولا"],["AI","+1264","Anguilla","أنغويلا"],["AG","+1268","Antigua and Barbuda","أنتيغوا وبربودا"],["AR","+54","Argentina","الأرجنتين"],["AM","+374","Armenia","أرمينيا"],["AW","+297","Aruba","أروبا"],["AU","+61","Australia","أستراليا"],["AT","+43","Austria","النمسا"],["AZ","+994","Azerbaijan","أذربيجان"],["BS","+1242","Bahamas","جزر الباهاما"],["BH","+973","Bahrain","البحرين"],["BD","+880","Bangladesh","بنغلاديش"],["BB","+1246","Barbados","بربادوس"],["BY","+375","Belarus","بيلاروسيا"],["BE","+32","Belgium","بلجيكا"],["BZ","+501","Belize","بليز"],["BJ","+229","Benin","بنين"],["BM","+1441","Bermuda","برمودا"],["BT","+975","Bhutan","بوتان"],["BO","+591","Bolivia","بوليفيا"],["BA","+387","Bosnia and Herzegovina","البوسنة والهرسك"],["BW","+267","Botswana","بوتسوانا"],["BV","+47","Bouvet Island","جزيرة بوفيه"],["BR","+55","Brazil","البرازيل"],["IO","+246","British Indian Ocean Territory","إقليم المحيط الهندي البريطاني"],["VG","+1284","British Virgin Islands","جزر فيرجن البريطانية"],["BN","+673","Brunei","بروناي"],["BG","+359","Bulgaria","بلغاريا"],["BF","+226","Burkina Faso","بوركينا فاسو"],["BI","+257","Burundi","بوروندي"],["KH","+855","Cambodia","كمبوديا"],["CM","+237","Cameroon","الكاميرون"],["CA","+1","Canada","كندا"],["CV","+238","Cape Verde","الرأس الأخضر"],["BQ","+599","Caribbean Netherlands","الجزر الكاريبية الهولندية"],["KY","+1345","Cayman Islands","جزر كايمان"],["CF","+236","Central African Republic","جمهورية أفريقيا الوسطى"],["TD","+235","Chad","تشاد"],["CL","+56","Chile","تشيلي"],["CN","+86","China","الصين"],["CX","+61","Christmas Island","جزيرة كريسماس"],["CC","+61","Cocos (Keeling) Islands","جزر كوكوس"],["CO","+57","Colombia","كولومبيا"],["KM","+269","Comoros","جزر القمر"],["CG","+242","Congo","الكونغو"],["CK","+682","Cook Islands","جزر كوك"],["CR","+506","Costa Rica","كوستاريكا"],["HR","+385","Croatia","كرواتيا"],["CU","+53","Cuba","كوبا"],["CW","+599","Curaçao","كوراساو"],["CY","+357","Cyprus","قبرص"],["CZ","+420","Czechia","التشيك"],["CD","+243","DR Congo","الكونغو الديمقراطية"],["DK","+45","Denmark","الدنمارك"],["DJ","+253","Djibouti","جيبوتي"],["DM","+1767","Dominica","دومينيكا"],["DO","+1","Dominican Republic","جمهورية الدومينيكان"],["EC","+593","Ecuador","الإكوادور"],["EG","+20","Egypt","مصر"],["SV","+503","El Salvador","السلفادور"],["GQ","+240","Equatorial Guinea","غينيا الاستوائية"],["ER","+291","Eritrea","إريتريا"],["EE","+372","Estonia","إستونيا"],["SZ","+268","Eswatini","إسواتيني"],["ET","+251","Ethiopia","إثيوبيا"],["FK","+500","Falkland Islands","جزر فوكلاند"],["FO","+298","Faroe Islands","جزر فارو"],["FJ","+679","Fiji","فيجي"],["FI","+358","Finland","فنلندا"],["FR","+33","France","فرنسا"],["GF","+594","French Guiana","غيانا الفرنسية"],["PF","+689","French Polynesia","بولينيزيا الفرنسية"],["TF","+262","French Southern and Antarctic Lands","الأراضي الفرنسية الجنوبية"],["GA","+241","Gabon","الغابون"],["GM","+220","Gambia","غامبيا"],["GE","+995","Georgia","جورجيا"],["DE","+49","Germany","ألمانيا"],["GH","+233","Ghana","غانا"],["GI","+350","Gibraltar","جبل طارق"],["GR","+30","Greece","اليونان"],["GL","+299","Greenland","غرينلاند"],["GD","+1473","Grenada","غرينادا"],["GP","+590","Guadeloupe","غوادلوب"],["GU","+1671","Guam","غوام"],["GT","+502","Guatemala","غواتيمالا"],["GG","+44","Guernsey","غيرنزي"],["GN","+224","Guinea","غينيا"],["GW","+245","Guinea-Bissau","غينيا بيساو"],["GY","+592","Guyana","غيانا"],["HT","+509","Haiti","هايتي"],["HN","+504","Honduras","هندوراس"],["HK","+852","Hong Kong","هونغ كونغ"],["HU","+36","Hungary","هنغاريا"],["IS","+354","Iceland","آيسلندا"],["IN","+91","India","الهند"],["ID","+62","Indonesia","إندونيسيا"],["IR","+98","Iran","إيران"],["IQ","+964","Iraq","العراق"],["IE","+353","Ireland","أيرلندا"],["IM","+44","Isle of Man","جزيرة مان"],["IL","+972","Israel","إسرائيل"],["IT","+39","Italy","إيطاليا"],["CI","+225","Ivory Coast","ساحل العاج"],["JM","+1876","Jamaica","جامايكا"],["JP","+81","Japan","اليابان"],["JE","+44","Jersey","جيرزي"],["JO","+962","Jordan","الأردن"],["KZ","+7","Kazakhstan","كازاخستان"],["KE","+254","Kenya","كينيا"],["KI","+686","Kiribati","كيريباتي"],["XK","+383","Kosovo","كوسوفو"],["KW","+965","Kuwait","الكويت"],["KG","+996","Kyrgyzstan","قيرغيزستان"],["LA","+856","Laos","لاوس"],["LV","+371","Latvia","لاتفيا"],["LB","+961","Lebanon","لبنان"],["LS","+266","Lesotho","ليسوتو"],["LR","+231","Liberia","ليبيريا"],["LY","+218","Libya","ليبيا"],["LI","+423","Liechtenstein","ليختنشتاين"],["LT","+370","Lithuania","ليتوانيا"],["LU","+352","Luxembourg","لوكسمبورغ"],["MO","+853","Macau","ماكاو"],["MG","+261","Madagascar","مدغشقر"],["MW","+265","Malawi","مالاوي"],["MY","+60","Malaysia","ماليزيا"],["MV","+960","Maldives","المالديف"],["ML","+223","Mali","مالي"],["MT","+356","Malta","مالطا"],["MH","+692","Marshall Islands","جزر مارشال"],["MQ","+596","Martinique","مارتينيك"],["MR","+222","Mauritania","موريتانيا"],["MU","+230","Mauritius","موريشيوس"],["YT","+262","Mayotte","مايوت"],["MX","+52","Mexico","المكسيك"],["FM","+691","Micronesia","ميكرونيزيا"],["MD","+373","Moldova","مولدوفا"],["MC","+377","Monaco","موناكو"],["MN","+976","Mongolia","منغوليا"],["ME","+382","Montenegro","الجبل الأسود"],["MS","+1664","Montserrat","مونتسيرات"],["MA","+212","Morocco","المغرب"],["MZ","+258","Mozambique","موزمبيق"],["MM","+95","Myanmar","ميانمار"],["NA","+264","Namibia","ناميبيا"],["NR","+674","Nauru","ناورو"],["NP","+977","Nepal","نيبال"],["NL","+31","Netherlands","هولندا"],["NC","+687","New Caledonia","كاليدونيا الجديدة"],["NZ","+64","New Zealand","نيوزيلندا"],["NI","+505","Nicaragua","نيكاراغوا"],["NE","+227","Niger","النيجر"],["NG","+234","Nigeria","نيجيريا"],["NU","+683","Niue","نييوي"],["NF","+672","Norfolk Island","جزيرة نورفولك"],["KP","+850","North Korea","كوريا الشمالية"],["MK","+389","North Macedonia","مقدونيا الشمالية"],["MP","+1670","Northern Mariana Islands","جزر ماريانا الشمالية"],["NO","+47","Norway","النرويج"],["OM","+968","Oman","عُمان"],["PK","+92","Pakistan","باكستان"],["PW","+680","Palau","بالاو"],["PS","+970","Palestine","فلسطين"],["PA","+507","Panama","بنما"],["PG","+675","Papua New Guinea","بابوا غينيا الجديدة"],["PY","+595","Paraguay","باراغواي"],["PE","+51","Peru","بيرو"],["PH","+63","Philippines","الفلبين"],["PN","+64","Pitcairn Islands","جزر بيتكيرن"],["PL","+48","Poland","بولندا"],["PT","+351","Portugal","البرتغال"],["PR","+1","Puerto Rico","بورتوريكو"],["QA","+974","Qatar","قطر"],["RO","+40","Romania","رومانيا"],["RU","+7","Russia","روسيا"],["RW","+250","Rwanda","رواندا"],["RE","+262","Réunion","ريونيون"],["BL","+590","Saint Barthélemy","سان بارتيلمي"],["SH","+2","Saint Helena, Ascension and Tristan da Cunha","سانت هيلينا"],["KN","+1869","Saint Kitts and Nevis","سانت كيتس ونيفيس"],["LC","+1758","Saint Lucia","سانت لوسيا"],["MF","+590","Saint Martin","سانت مارتن"],["PM","+508","Saint Pierre and Miquelon","سان بيير وميكلون"],["VC","+1784","Saint Vincent and the Grenadines","سانت فينسنت والغرينادين"],["WS","+685","Samoa","ساموا"],["SM","+378","San Marino","سان مارينو"],["SA","+966","Saudi Arabia","السعودية"],["SN","+221","Senegal","السنغال"],["RS","+381","Serbia","صربيا"],["SC","+248","Seychelles","سيشل"],["SL","+232","Sierra Leone","سيراليون"],["SG","+65","Singapore","سنغافورة"],["SX","+1721","Sint Maarten","سينت مارتن"],["SK","+421","Slovakia","سلوفاكيا"],["SI","+386","Slovenia","سلوفينيا"],["SB","+677","Solomon Islands","جزر سليمان"],["SO","+252","Somalia","الصومال"],["ZA","+27","South Africa","جنوب أفريقيا"],["GS","+500","South Georgia","جورجيا الجنوبية"],["KR","+82","South Korea","كوريا الجنوبية"],["SS","+211","South Sudan","جنوب السودان"],["ES","+34","Spain","إسبانيا"],["LK","+94","Sri Lanka","سريلانكا"],["SD","+249","Sudan","السودان"],["SR","+597","Suriname","سورينام"],["SJ","+4779","Svalbard and Jan Mayen","سفالبارد وجان ماين"],["SE","+46","Sweden","السويد"],["CH","+41","Switzerland","سويسرا"],["SY","+963","Syria","سوريا"],["ST","+239","São Tomé and Príncipe","ساو تومي وبرينسيبي"],["TW","+886","Taiwan","تايوان"],["TJ","+992","Tajikistan","طاجيكستان"],["TZ","+255","Tanzania","تنزانيا"],["TH","+66","Thailand","تايلاند"],["TL","+670","Timor-Leste","تيمور الشرقية"],["TG","+228","Togo","توغو"],["TK","+690","Tokelau","توكيلاو"],["TO","+676","Tonga","تونغا"],["TT","+1868","Trinidad and Tobago","ترينيداد وتوباغو"],["TN","+216","Tunisia","تونس"],["TM","+993","Turkmenistan","تركمانستان"],["TC","+1649","Turks and Caicos Islands","جزر توركس وكايكوس"],["TV","+688","Tuvalu","توفالو"],["TR","+90","Türkiye","تركيا"],["UG","+256","Uganda","أوغندا"],["UA","+380","Ukraine","أوكرانيا"],["AE","+971","United Arab Emirates","الإمارات"],["GB","+44","United Kingdom","المملكة المتحدة"],["US","+1","United States","الولايات المتحدة"],["UM","+1808","United States Minor Outlying Islands","جزر الولايات المتحدة النائية"],["VI","+1340","United States Virgin Islands","جزر فيرجن الأمريكية"],["UY","+598","Uruguay","أوروغواي"],["UZ","+998","Uzbekistan","أوزبكستان"],["VU","+678","Vanuatu","فانواتو"],["VA","+3","Vatican City","الفاتيكان"],["VE","+58","Venezuela","فنزويلا"],["VN","+84","Vietnam","فيتنام"],["WF","+681","Wallis and Futuna","واليس وفوتونا"],["EH","+2","Western Sahara","الصحراء الغربية"],["YE","+967","Yemen","اليمن"],["ZM","+260","Zambia","زامبيا"],["ZW","+263","Zimbabwe","زيمبابوي"],["AX","+35818","Åland Islands","جزر أولاند"]];
const S={lang:localStorage.b4Lang||'en',theme:localStorage.b4Theme||'light',view:'home',me:null,students:[],teachers:[],subjects:[],exams:[],accounts:[],permissions:[],users:[],notifications:[],notificationSettings:{exam_notifications:1,exam_results:1,system_notifications:1,push_enabled:0},examReview:null,examRun:null,examResult:null,examAnswers:null,developers:[],serverNowMs:0,serverClockOffsetMs:0,serverTimeZone:'Africa/Cairo',error:'',offlineMode:false};
const L={en:{dashboard:'Dashboard',students:'Students',teachers:'Teachers',subjects:'Subjects',schedule:'Schedule',assignments:'Assignments',resources:'Resources',exams:'Exam Center',announcements:'Announcements',chat:'Class Chat',teacherChat:'Teacher Chat',admin:'Admin Center',teacherCenter:'Teacher Center',settings:'Settings',developers:'Developers',reportBug:'Report Bug',login:'Login',logout:'Log out',activate:'Activation Key',ai:'B4 AI',search:'Search...',guest:'Guest',save:'Save',add:'Add',edit:'Edit',delete:'Delete',open:'Open resource',light:'Light mode',dark:'Dark mode',english:'English',arabic:'Arabic',administrator:'Administrator — all permissions',superAdmin:'Super Admin',classRole:'Class role',systemAccess:'System access'},ar:{dashboard:'الرئيسية',students:'الطلاب',teachers:'المدرسين',subjects:'المواد',schedule:'الجدول',assignments:'الواجبات',resources:'المصادر',exams:'الامتحانات',announcements:'الإعلانات',chat:'شات الفصل',teacherChat:'شات المدرسين',admin:'مركز الإدارة',teacherCenter:'مركز المدرس',settings:'الإعدادات',developers:'المطورون',reportBug:'الإبلاغ عن مشكلة',login:'تسجيل الدخول',logout:'تسجيل الخروج',activate:'مفتاح التفعيل',ai:'مساعد B4',search:'ابحث...',guest:'زائر',save:'حفظ',add:'إضافة',edit:'تعديل',delete:'حذف',open:'فتح المصدر',light:'الوضع النهاري',dark:'الوضع الليلي',english:'الإنجليزية',arabic:'العربية',administrator:'مدير النظام — كل الصلاحيات',superAdmin:'المشرف الأعلى',classRole:'دور الحساب',systemAccess:'صلاحية النظام'}};
const t=k=>L[S.lang][k]||k;

const UI_AR={
"Welcome to امتحني شكرا":"أهلاً بك في امتحني شكرا","امتحني شكرا":"امتحني شكرا","امتحني شكرا":"امتحني شكرا","امتحني شكرا":"امتحني شكرا","Ask امتحني شكرا":"اسأل مساعد امتحني شكرا","Students":"الطلاب","Teachers":"المدرسون","Subjects":"المواد","Assignments":"الواجبات","View":"عرض","Sign in to create and run your exams.":"سجّل الدخول لإنشاء امتحاناتك ومتابعتها.","No announcements.":"لا توجد إعلانات حاليًا.","ONLINE":"متصل","Open AI":"فتح المساعد الذكي","امتحني شكرا installed ✓":"تم تثبيت امتحني شكرا ✓","Installing امتحني شكرا…":"جارٍ تثبيت امتحني شكرا…","Could not open the install prompt":"تعذّر فتح نافذة التثبيت","Confirm action":"تأكيد الإجراء","Confirm":"تأكيد","Cancel":"إلغاء","امتحني شكرا":"امتحني شكرا","امتحني شكرا":"امتحني شكرا","امتحني شكرا":"امتحني شكرا","Subjects and resources.":"المواد والمصادر","No subjects.":"لا توجد مواد حاليًا.","Remove file":"إزالة الملف","Period":"الحصة","BREAK 1":"الفسحة الأولى","BREAK 2":"الفسحة الثانية","Edit schedule":"تعديل الجدول","Expand":"توسيع","Day":"اليوم","No deadline":"لا يوجد موعد نهائي","No Deadline":"من غير موعد نهائي","Exam Result":"نتيجة الامتحان","Your submission has been recorded.":"تم تسجيل تسليمك.","Write your name to start.":"اكتب اسمك عشان تبدأ.","Exam":"امتحان","← My results":"نتائجي ←","Deadline passed":"انتهى الموعد النهائي","Time left":"الوقت المتبقي","No file attached":"لم يتم إرفاق ملف","Submissions":"التسليمات","No exams.":"لا توجد امتحانات حاليًا.","Exam time":"مدة الامتحان","Open":"فتح","Website temporarily locked":"الموقع مغلق مؤقتًا","No file selected":"لم يتم اختيار ملف","The assignment deadline has passed":"انتهى موعد تسليم الواجب","Submit your work":"سلّم واجبك","Upload any file up to 25 MB. You can replace your submission before the deadline.":"ارفع أي ملف بحجم يصل إلى 25 ميجابايت. يمكنك استبدال التسليم قبل الموعد النهائي.","Upload & Submit":"رفع وتسليم","Your submission":"تسليمك","ASSIGNMENT":"الواجب","Open assignment file":"فتح ملف الواجب","No assignment file attached.":"لا يوجد ملف مرفق بالواجب.","Assignment":"الواجب","Title":"العنوان","Assignment file":"ملف الواجب","Current file:":"الملف الحالي:","Subject":"المادة","Description":"الوصف","Deadline":"الموعد النهائي","Save":"حفظ","TEACHER CENTER":"مركز المدرس","Assignment submissions":"تسليمات الواجبات","Open file ↗":"فتح الملف ↗","No file":"لا يوجد ملف","No student submissions yet.":"لا توجد تسليمات من الطلاب حتى الآن.","Open subject →":"فتح المادة ←","No resources.":"لا توجد مصادر حاليًا.","View Answers":"عرض الإجابات","Exam Locked — waiting for Teacher":"الامتحان مغلق — في انتظار المدرس","Continue Exam":"متابعة الامتحان","Copy Exam Link":"نسخ رابط الامتحان","Exam time":"وقت الامتحان","Exams, submissions and results.":"الامتحانات والتسليمات والنتائج","class announcements.":"إعلانات الفصل","Choose file":"اختر ملفًا","Delete your uploaded submission?":"هل تريد حذف التسليم الذي رفعته؟","Remove this assignment file?":"هل تريد إزالة ملف الواجب؟","Lessons, links and PDFs.":"الدروس والروابط وملفات PDF","Exams, submissions and results.":"الامتحانات والتسليمات والنتائج","No items yet.":"لا توجد عناصر حتى الآن.","Not sent":"لم يتم الإرسال","Seen by everyone":"تمت مشاهدته من الجميع","Delivered to everyone":"تم تسليمه للجميع","Sent":"تم الإرسال","Deleted user":"مستخدم محذوف","Roles":"الأدوار","Permissions":"الصلاحيات","Accounts":"الحسابات","Manage Students":"إدارة الطلاب","Manage Teachers":"إدارة المدرسين","Activation Keys":"مفاتيح التفعيل","Manage Badges":"إدارة الشارات","Manage Subjects":"إدارة المواد","Manage Schedule":"إدارة الجدول","Manage Assignments":"إدارة الواجبات","Manage Resources":"إدارة المصادر","Manage Exams":"إدارة الامتحانات","Manage Announcements":"إدارة الإعلانات","Teacher tools":"أدوات المدرس","Create assignments":"إنشاء واجبات","Assignment submissions":"تسليمات الواجبات","Profile":"الملف الشخصي","Display name":"اسم العرض","Profile picture":"الصورة الشخصية","Preferences":"التفضيلات","B4 Alerts":"تنبيهات B4","Device Notifications":"إشعارات الجهاز","The Wep Devoleper":"مطور الويب","No developers added yet.":"لم تتم إضافة مطورين حتى الآن.","Open profile ↗":"فتح الملف الشخصي ↗","What went wrong?":"إيه المشكلة اللي قابلتك؟","Problem description":"وصف المشكلة","Attach images or videos":"إرفاق صور أو فيديوهات","Optional • Up to 5 files • 15 MB per file":"اختياري • حتى 5 ملفات • 15 ميجابايت للملف","Submit report":"إرسال البلاغ","No files selected":"لم يتم اختيار ملفات","Description must be 10–5000 characters":"الوصف لازم يكون من 10 إلى 5000 حرف","Check the number and size of attachments":"راجع عدد الملفات وحجم المرفقات","Report submitted successfully ✓":"تم إرسال البلاغ بنجاح ✓","Your report has been received":"وصلنا بلاغك","Thanks for helping us improve the website.":"شكرًا لمساعدتنا في تحسين الموقع.","Could not submit report":"تعذّر إرسال البلاغ","Roles":"الأدوار","Account role is only Student or Teacher. Super Admin is a private system flag, never a role.":"دور الحساب إما طالب أو مدرس فقط. أما المشرف الأعلى فهو صلاحية نظام خاصة وليس دورًا.","Permissions":"الصلاحيات","Direct permissions are independent from the account role.":"الصلاحيات المباشرة مستقلة عن دور الحساب.","Login successful ✓":"تم تسجيل الدخول بنجاح ✓","Forgot my password":"نسيت كلمة المرور","One-time key":"مفتاح استخدام لمرة واحدة","Create account":"إنشاء حساب","Alerts":"التنبيهات","ACCOUNT RECOVERY":"استعادة الحساب","Find Your Account":"العثور على حسابك","Enter the Gmail address linked to your B4 Class Google account.":"أدخل عنوان Gmail المرتبط بحساب Google الخاص بك في B4 Class.","Gmail address":"عنوان Gmail","Send Verification Code →":"إرسال رمز التحقق ←","Back to Login":"العودة لتسجيل الدخول","VERIFY YOUR ACCOUNT":"التحقق من حسابك","Enter Your Code":"أدخل رمز التحقق","We sent a 4-digit code to":"أرسلنا رمزًا مكوّنًا من 4 أرقام إلى","Verify Code →":"تحقق من الرمز ←","Resend available in 60s":"يمكنك إعادة الإرسال خلال 60 ثانية","Resend Code":"إعادة إرسال الرمز","Use another email":"استخدام بريد إلكتروني آخر","ALMOST DONE":"أوشكت على الانتهاء","Create New Password":"إنشاء كلمة مرور جديدة","Choose a new password with at least 8 characters.":"اختر كلمة مرور جديدة لا تقل عن 8 أحرف.","New Password":"كلمة المرور الجديدة","Confirm Password":"تأكيد كلمة المرور","Change password":"تغيير كلمة السر","Current password":"كلمة المرور الحالية","Ask a study question.":"اسأل سؤالًا دراسيًا.","Send":"إرسال","Message":"الرسالة","Reply":"رد","Close":"إغلاق","Edit message":"تعديل الرسالة","Message updated ✓":"تم تحديث الرسالة ✓","Message deleted ✓":"تم حذف الرسالة ✓","Delete message?":"هل تريد حذف الرسالة؟","Reply mode enabled":"تم تفعيل وضع الرد","Replying to":"الرد على","No exam activity yet.":"لا توجد أنشطة امتحانات حتى الآن.","Loading site status…":"جارٍ تحميل حالة الموقع…","SITE STATUS":"حالة الموقع","Visitor message":"رسالة الزوار","Lock":"قفل","MANAGE SITE":"إدارة الموقع","Lock Site":"قفل الموقع","Lock message":"رسالة القفل","Site is Locked":"الموقع مقفول","Site is Open":"الموقع مفتوح","Visitors are blocked. Super Admin access remains available.":"تم منع دخول الزوار. يظل دخول المشرف الأعلى متاحًا.","The website is currently available to everyone.":"الموقع متاح حاليًا للجميع.","Account role":"دور الحساب","Class identity":"هوية الفصل","System access":"صلاحية النظام","Super Admin has every permission automatically.":"يمتلك المشرف الأعلى جميع الصلاحيات تلقائيًا.","Save permissions":"حفظ الصلاحيات","Choose student":"اختر طالبًا","Choose teacher":"اختر مدرسًا","Identity type":"نوع الهوية","Student":"طالب","Teacher":"مدرس","No class identity":"لا توجد هوية فصل","Save identity":"حفظ الهوية","Link Teacher Profile":"ربط ملف المدرس","Choose the teacher profile this account represents.":"اختر ملف المدرس الذي يمثله هذا الحساب.","Save Teacher role":"حفظ دور المدرس","Link Student Profile":"ربط ملف الطالب","Choose the student profile this account represents.":"اختر ملف الطالب الذي يمثله هذا الحساب.","Save Student role":"حفظ دور الطالب","ACCOUNT MANAGEMENT":"إدارة الحسابات","Manage passwords, sessions and access":"إدارة كلمات المرور والجلسات وصلاحيات الدخول","Google not linked":"حساب Google غير مرتبط","Identity":"الهوية","Status":"الحالة","Create one-time link":"إنشاء رابط لمرة واحدة","Reset Password":"إعادة تعيين كلمة المرور","End Session":"إنهاء الجلسة","No accounts found.":"لم يتم العثور على حسابات.","One-time account link":"رابط حساب لمرة واحدة","Link copied. It expires in 15 minutes and works once only. Anyone who opens it first will enter this student account.":"تم نسخ الرابط. تنتهي صلاحيته خلال 15 دقيقة ويعمل مرة واحدة فقط. أول شخص يفتحه سيتمكن من الدخول إلى حساب الطالب هذا.","Copy link":"نسخ الرابط","this account":"هذا الحساب","ACCOUNT SECURITY":"أمان الحساب","Set a new password for":"تعيين كلمة مرور جديدة لـ","The old password will stop working immediately.":"ستتوقف كلمة المرور القديمة عن العمل فورًا.","Minimum 8 characters":"8 أحرف على الأقل","Change Password":"تغيير كلمة المرور","Session ended ✓":"تم إنهاء الجلسة ✓","ACCESS CONTROL":"التحكم في الوصول","Activation keys":"مفاتيح التفعيل","Create, copy and revoke B4 access keys.":"إنشاء مفاتيح دخول B4 ونسخها وإلغاء تفعيلها.","Generate key":"إنشاء مفتاح","Unassigned":"غير مخصص","Copy":"نسخ","Revoke":"إلغاء التفعيل","No activation keys yet.":"لا توجد مفاتيح تفعيل حتى الآن.","This older key cannot be recovered":"لا يمكن استرجاع مفتاح التفعيل القديم هذا","Activation key copied ✓":"تم نسخ مفتاح التفعيل ✓","Key revoked ✓":"تم إلغاء تفعيل المفتاح ✓","Key deleted ✓":"تم حذف المفتاح ✓","Generate activation key":"إنشاء مفتاح تفعيل","Activation key":"مفتاح التفعيل","Add badge":"إضافة شارة","Assign":"تعيين","Remove From":"إزالة من","Edit badge":"تعديل الشارة","Badge name":"اسم الشارة","Icon":"الأيقونة","Save badge":"حفظ الشارة","New badge":"شارة جديدة","Create":"إنشاء","Assign badge":"تعيين شارة","Manage admin access":"إدارة صلاحيات المشرف","Grant to a person":"منح الصلاحية لشخص","Admin access":"صلاحيات الإدارة","Save admin permissions":"حفظ صلاحيات الإدارة","Message content":"محتوى الرسالة","Additional details":"تفاصيل إضافية","Historical log":"سجل قديم","This log was created before detailed audit information was enabled. The original action, actor, time and entity information are shown above.":"تم إنشاء هذا السجل قبل تفعيل تفاصيل المراجعة. الإجراء الأصلي والمنفذ والوقت ومعلومات العنصر موضحة بالأعلى.","LOG DETAILS":"تفاصيل السجل","Activity + security · Live · Tap any log for details":"النشاط والأمان · مباشر · اضغط على أي سجل لعرض التفاصيل","No activity yet.":"لا توجد أنشطة حتى الآن.","Loading developers…":"جارٍ تحميل المطورين…","Developers":"المطورون","Title, name, photo, profile link and custom information.":"المسمى والاسم والصورة ورابط الملف الشخصي والمعلومات المخصصة.","Add developer":"إضافة مطور","No developers yet.":"لا يوجد مطورون حتى الآن.","Title / Role":"المسمى / الدور","Title / Role 2":"المسمى / الدور الثاني","Name":"الاسم","Profile / Discord / GitHub link":"رابط الملف الشخصي / Discord / GitHub","Photo":"الصورة","Save developer":"حفظ بيانات المطور","Save schedule":"حفظ الجدول","Link (optional)":"رابط (اختياري)","PDF (optional)":"ملف PDF (اختياري)","PDF files up to 20 MB.":"ملفات PDF حتى 20 ميجابايت.","Current PDF:":"ملف PDF الحالي:","Announcement":"إعلان","Publish":"نشر","TRUE":"صح","FALSE":"خطأ","Teacher graded":"تم التصحيح بواسطة المدرس","This question will not be auto-graded.":"لن يتم تصحيح هذا السؤال تلقائيًا.","Question":"السؤال","Remove":"إزالة","Type":"النوع","Multiple choice":"اختيار من متعدد","True / False":"صح / خطأ","Short answer":"إجابة قصيرة","Long answer":"إجابة مقالية","Points":"الدرجات","No questions yet. Add one.":"لا توجد أسئلة حتى الآن. أضف سؤالًا.","Add question":"إضافة سؤال","Time limit (minutes)":"المدة (بالدقائق)","Questions":"الأسئلة","Add questions from the bottom":"أضف الأسئلة من الأسفل","Save exam":"حفظ الامتحان","Exam Link":"رابط الامتحان","Copy this link and send it to your students.":"انسخ هذا الرابط وأرسله لطلابك.","Copy Link":"نسخ الرابط","EXAM CENTER":"مركز الامتحانات","Ready to start?":"جاهز للبدء؟","Full Screen & Start Exam":"ملء الشاشة وبدء الامتحان","True":"صح","False":"خطأ","Your handwritten answer":"إجابتك المكتوبة بخط اليد","Or send a photo of your handwritten answer":"أو ابعت صورة إجابتك المكتوبة بخط إيدك","Type the answer above, take a photo, or use both.":"اكتب إجابتك فوق، أو صوّرها، أو الاتنين مع بعض.","Write your long answer here…":"اكتب إجابتك هنا…","Write your answer on paper, then take a clear photo.":"اكتب إجابتك على ورقة ثم التقط صورة واضحة لها.","Your answer":"إجابتك","Loading…":"جارٍ التحميل…","Submit Exam":"تسليم الامتحان","← Back to Exams":"العودة إلى الامتحانات ←","EXAM UNAVAILABLE":"الامتحان غير متاح","Back to Exams":"العودة إلى الامتحانات","EXAM LOCKED":"الامتحان مقفول","Exam Locked":"الامتحان مقفول","Your answers were not deleted. A Teacher can unlock this attempt from Submissions.":"لم يتم حذف إجاباتك. يمكن للمدرس فتح المحاولة من قسم التسليمات.","Submitted successfully":"تم التسليم بنجاح","← Back":"← رجوع","Correct questions":"الأسئلة الصحيحة","MCQ & T/F completion":"اكتمال أسئلة الاختيار من متعدد والصح والخطأ","MANUAL GRADING":"تصحيح يدوي","Grade Answer":"تصحيح الإجابة","Student answer":"إجابة الطالب","✓ Correct":"✓ صحيحة","✕ Incorrect":"✕ خاطئة","Correct Answer":"الإجابة الصحيحة","Write the correct answer. This will be shown to the student.":"اكتب الإجابة الصحيحة. ستظهر هذه الإجابة للطالب.","Save as Incorrect":"حفظ كإجابة خاطئة","Exam Security Log":"سجل أمان الامتحان","Recorded":"تم التسجيل","No security events were recorded for this attempt.":"لم يتم تسجيل أي أحداث أمنية لهذه المحاولة.","Unlock":"فتح","Delete Submission":"حذف التسليم","Screenshot attempts:":"محاولات التقاط الشاشة:","Correct answer":"الإجابة الصحيحة","Security events:":"أحداث الأمان:","No submissions yet.":"لا توجد تسليمات حتى الآن.","More":"المزيد","Class members":"أفراد الفصل","Lessons and materials":"الدروس والمواد","Class timetable":"جدول الفصل","Account and preferences":"الحساب والتفضيلات","B4 development team":"فريق تطوير B4","Edit student":"تعديل بيانات الطالب","Add student":"إضافة طالب","Edit teacher":"تعديل بيانات المدرس","Add teacher":"إضافة مدرس","Delete student?":"هل تريد حذف الطالب؟","Delete teacher?":"هل تريد حذف المدرس؟","Subject":"المادة","Delete subject?":"هل تريد حذف المادة؟","Schedule":"الجدول","Resource title":"عنوان المصدر","Description":"الوصف","Please select a PDF file":"من فضلك اختر ملف PDF","PDF is too large — maximum size is 20 MB":"حجم ملف PDF كبير — الحد الأقصى 20 ميجابايت","Resource title is required":"عنوان المصدر مطلوب","Link must start with http:// or https://":"يجب أن يبدأ الرابط بـ http:// أو https://","Resource published ✓":"تم نشر المصدر ✓","Resource upload failed":"فشل رفع المصدر","Remove the attached PDF from this resource? The resource itself will remain.":"هل تريد إزالة ملف PDF المرفق؟ سيظل المصدر نفسه موجودًا.","Resource file removed ✓":"تمت إزالة ملف المصدر ✓","Delete developer?":"هل تريد حذف المطور؟","Delete this account permanently?":"هل تريد حذف هذا الحساب نهائيًا؟","Passwords do not match":"كلمتا المرور غير متطابقتين","Password must be at least 8 characters":"يجب ألا تقل كلمة المرور عن 8 أحرف","Password changed successfully ✓":"تم تغيير كلمة المرور بنجاح ✓","Could not change password":"تعذّر تغيير كلمة المرور","Delete this activation key permanently? This cannot be undone.":"هل تريد حذف مفتاح التفعيل نهائيًا؟ لا يمكن التراجع عن هذا الإجراء.","Revoke this activation key?":"هل تريد إلغاء تفعيل مفتاح التفعيل؟","No one has this badge":"لا يمتلك أي شخص هذه الشارة","Badge removed ✓":"تمت إزالة الشارة ✓","Badge deleted ✓":"تم حذف الشارة ✓","Badge assigned ✓":"تم تعيين الشارة ✓","Badge updated ✓":"تم تحديث الشارة ✓","Admin access":"صلاحيات الإدارة","Account deleted ✓":"تم حذف الحساب ✓","Class identity updated ✓":"تم تحديث هوية الفصل ✓","Role and profile link updated ✓":"تم تحديث الدور وربط الملف الشخصي ✓","Site locked ✓":"تم قفل الموقع ✓","Site opened ✓":"تم فتح الموقع ✓","Report status updated ✓":"تم تحديث حالة البلاغ ✓","Could not update report":"تعذّر تحديث البلاغ","Edit":"تعديل","Delete":"حذف","Add":"إضافة","No file selected":"لم يتم اختيار ملف","No one has this badge":"لا يوجد أحد لديه هذه الشارة","Open management":"فتح الإدارة","Google":"Google","Test Notification":"تجربة الإشعارات","Copy Exam Link":"نسخ رابط الامتحان","No exam activity yet.":"لا توجد أنشطة امتحانات حتى الآن."
,"Reset password":"تغيير كلمة المرور","Step 1 of 3 · Enter your phone, username or email.":"الخطوة ١ من ٣ · اكتب رقمك أو اسم المستخدم أو الإيميل.","Step 2 of 3 · Enter the 4-digit code we sent on WhatsApp.":"الخطوة ٢ من ٣ · اكتب الكود الرباعي اللي بعتناه على واتساب.","Step 2 of 3 · Enter the 4-digit code we emailed you.":"الخطوة ٢ من ٣ · اكتب الكود الرباعي اللي بعتناه على إيميلك.","Step 3 of 3 · Choose a new password.":"الخطوة ٣ من ٣ · اختار كلمة سر جديدة.","Next →":"التالي ←","Back":"رجوع","Back to sign in":"رجوع لتسجيل الدخول","Code sent on WhatsApp to":"الكود اتبعت على واتساب على","Change number":"تغيير الرقم","Send a new code":"ابعت كود جديد","Code confirmed for":"تم تأكيد الكود لـ","Enter the 4-digit code":"اكتب الكود الرباعي","Enter your phone, username or email":"اكتب رقمك أو اسم المستخدم أو الإيميل","No account uses that number, username or email":"مفيش حساب بالرقم أو اسم المستخدم أو الإيميل ده","That code is not correct":"الكود مش صح","New code sent":"اتبعت كود جديد","Code sent on WhatsApp":"الكود اتبعت على واتساب","Could not send the code":"مقدرناش نبعت الكود","Password changed. Sign in with the new one.":"كلمة السر اتغيرت. سجّل الدخول بالجديدة.","That account has no WhatsApp number saved. Ask the site admin for help.":"الحساب ده مفيش عليه رقم واتساب. كلّم أدمن الموقع يساعده.","That code has expired. Request a new one.":"الكود انتهت صلاحيته. اطلب واحد جديد.","Too many attempts on that code. Request a new one.":"محاولات كتير على الكود ده. اطلب واحد جديد.","Request a new code":"اطلب كود جديد","The two passwords do not match":"كلمتا المرور مش متطابقتين","Phone, username or email":"الرقم أو اسم المستخدم أو الإيميل","New password":"كلمة المرور الجديدة","Confirm new password":"تأكيد كلمة السر الجديدة","Exams":"الاختبارات","Users":"المستخدمون","How should the exam run?":"الامتحان يشتغل إزاي؟","Pick the timing style. You can change it later from Edit.":"اختار نظام الوقت. تقدر تغيره بعدين من Edit.","Normal exam":"امتحان عادي","Every question on one page, with one timer for the whole exam.":"كل الأسئلة في صفحه واحدة، ومؤقت واحد للامتحان كله.","Per-question timer":"وقت لكل سؤال","One question at a time. You set the seconds for each question: when the time ends it moves on by itself, the taker can skip early, and nobody can go back to a question.":"سؤال واحد في المره. انت اللي بتحدد ثواني كل سؤال: لما الوقت يخلص ينقل لوحده، والطالب يقدر يعمل Skip، ومحدش يرجع لسؤال خلص.","Minutes for this question":"دقائق السؤال ده"
,"Give every question a time between 1 and 60 minutes":"حدد لكل سؤال وقت بين دقيقة و٦٠ دقيقة","Next question →":"السؤال اللي بعده ←","Skip →":"تخطي ←","Finish exam":"سلّم الامتحان","This is the last question.":"ده آخر سؤال.","You cannot return to a question once it is done.":"مش هتقدر ترجع لسؤال بعد ما تخلصه.","That was the last question":"ده كان آخر سؤال","No limit on this question":"السؤال ده من غير وقت","Give every question a time between 5 and 3600 seconds":"حدد لكل سؤال وقت بين 5 و 3600 ثانية"};

Object.assign(UI_AR,{
"Scroll to latest messages":"الانتقال إلى أحدث الرسائل","Roles":"الأدوار","Account role is only Student or Teacher. Super Admin is a private system flag, never a role.":"دور الحساب إما طالب أو مدرس فقط. المشرف الأعلى صلاحية نظام خاصة وليس دورًا.","Direct permissions are independent from the account role. Administrator grants every permission.":"الصلاحيات المباشرة مستقلة عن دور الحساب. المدير يمتلك جميع الصلاحيات.","Activation key, Google link, password and sessions.":"مفتاح التفعيل وربط Google وكلمة المرور والجلسات.","Display name":"اسم العرض","Password":"كلمة المرور","or":"أو","One-time key":"مفتاح لمرة واحدة","Enable B4 Notifications":"تفعيل إشعارات B4","Allow notifications so you can receive messages, exams and assignments even when B4 is closed.":"اسمح بالإشعارات لتصلك الرسائل والامتحانات والواجبات حتى عندما يكون B4 مغلقًا.","Your browser will ask for permission once.":"سيطلب المتصفح إذنك مرة واحدة.","Allow Notifications":"السماح بالإشعارات","This browser does not support device notifications":"هذا المتصفح لا يدعم إشعارات الجهاز","Device notifications require HTTPS":"إشعارات الجهاز تتطلب اتصال HTTPS","Device notifications are not supported here — try Chrome":"إشعارات الجهاز غير مدعومة هنا — جرّب Chrome","Enabling device notifications…":"جارٍ تفعيل إشعارات الجهاز…","Notifications are blocked in browser settings — allow them for this site and try again":"الإشعارات محظورة من إعدادات المتصفح — اسمح بها للموقع ثم حاول مرة أخرى","Notification permission was not granted":"لم يتم منح إذن الإشعارات","Please log in first":"من فضلك سجّل الدخول أولًا","Device notifications enabled ✓":"تم تفعيل إشعارات الجهاز ✓","Could not enable notifications:":"تعذّر تفعيل الإشعارات:","Could not enable device notifications":"تعذّر تفعيل إشعارات الجهاز","Sending test notification…":"جارٍ إرسال إشعار تجريبي…","Test push sent ✓":"تم إرسال الإشعار التجريبي ✓","Push test failed:":"فشل اختبار الإشعار:","Device notifications disabled":"تم إيقاف إشعارات الجهاز","Could not disable device notifications":"تعذّر إيقاف إشعارات الجهاز","Notification enabled ✓":"تم تفعيل الإشعار ✓","Notification disabled":"تم إيقاف الإشعار","Read":"مقروء","Mark read":"تحديد كمقروء","No unread notifications":"لا توجد إشعارات غير مقروءة","No notifications":"لا توجد إشعارات","You are all caught up":"أنت على اطلاع بكل جديد","Notifications":"الإشعارات","unread":"غير مقروء","Everything is read":"تمت قراءة كل الإشعارات","All":"الكل","Unread":"غير مقروء","Mark all read":"تحديد الكل كمقروء","Delete read":"حذف المقروء","All notifications marked as read ✓":"تم تحديد كل الإشعارات كمقروءة ✓","Read notifications deleted":"تم حذف الإشعارات المقروءة","Find Your Account":"العثور على حسابك","Enter your Gmail address":"أدخل عنوان Gmail الخاص بك","Verification code sent ✓":"تم إرسال رمز التحقق ✓","Could not send the verification code":"تعذّر إرسال رمز التحقق","Digit 1":"الرقم الأول","Digit 2":"الرقم الثاني","Digit 3":"الرقم الثالث","Digit 4":"الرقم الرابع","Resend Code":"إعادة إرسال الرمز","New code sent ✓":"تم إرسال رمز جديد ✓","Could not resend the code":"تعذّر إعادة إرسال الرمز","Create New Password →":"إنشاء كلمة مرور جديدة ←","Enter your Gmail address":"أدخل عنوان Gmail الخاص بك","Login successful ✓":"تم تسجيل الدخول بنجاح ✓","Account created ✓":"تم إنشاء الحساب ✓","Enable B4 Notifications":"تفعيل إشعارات B4","Admin Center":"مركز الإدارة","Teacher Center":"مركز المدرس","Account role is only Student or Teacher.":"دور الحساب إما طالب أو مدرس فقط.","Administrator grants every permission.":"المدير يمتلك جميع الصلاحيات.","Accounts":"الحسابات","Manage passwords, sessions and access":"إدارة كلمات المرور والجلسات وصلاحيات الدخول","Google not linked":"حساب Google غير مرتبط","No accounts found.":"لم يتم العثور على حسابات.","Set class identity":"تعيين هوية الفصل","STUDENT":"طالب","TEACHER":"مدرس","SUPER ADMIN • SYSTEM":"مشرف أعلى • النظام","Standard":"عادي","ADMINISTRATOR":"مدير","Unassigned":"غير مخصص","Generate key":"إنشاء مفتاح","No activation keys yet.":"لا توجد مفاتيح تفعيل حتى الآن.","No one has this badge":"لا أحد يمتلك هذه الشارة","No exam activity yet.":"لا توجد أنشطة امتحانات حتى الآن.","No activity yet.":"لا توجد أنشطة حتى الآن.","No developers yet.":"لا يوجد مطورون حتى الآن.","Open link ↗":"فتح الرابط ↗","Main Dev":"المطور الرئيسي","Frontend Developer":"مطور الواجهة الأمامية","Student code":"كود الطالب","Teacher code":"كود المدرس","Official name":"الاسم الرسمي","Subject name":"اسم المادة","Teacher":"المدرس","Sunday":"الأحد","Monday":"الاثنين","Tuesday":"الثلاثاء","Wednesday":"الأربعاء","Thursday":"الخميس","Resource title":"عنوان المصدر","Save changes":"حفظ التغييرات","Publish resource":"نشر المصدر","Please select a PDF file":"من فضلك اختر ملف PDF","PDF is too large — maximum size is 20 MB":"حجم ملف PDF أكبر من المسموح — الحد الأقصى 20 ميجابايت","Resource title is required":"عنوان المصدر مطلوب","Link must start with http:// or https://":"يجب أن يبدأ الرابط بـ http:// أو https://","Resource published ✓":"تم نشر المصدر ✓","Resource upload failed":"فشل رفع المصدر","Remove the attached PDF from this resource? The resource itself will remain.":"هل تريد إزالة ملف PDF المرفق؟ سيظل المصدر نفسه موجودًا.","Could not remove resource file":"تعذّر إزالة ملف المصدر","Announcement":"إعلان","Category":"التصنيف","Publish":"نشر","Add developer":"إضافة مطور","Edit developer":"تعديل بيانات المطور","Title / Role":"المسمى / الدور","Title / Role 2":"المسمى / الدور الثاني","Profile / Discord / GitHub link":"رابط الملف الشخصي / Discord / GitHub","Photo":"الصورة","Save developer":"حفظ بيانات المطور","Add student":"إضافة طالب","Edit student":"تعديل بيانات الطالب","Add teacher":"إضافة مدرس","Edit teacher":"تعديل بيانات المدرس","Delete student?":"هل تريد حذف الطالب؟","Delete teacher?":"هل تريد حذف المدرس؟","Delete subject?":"هل تريد حذف المادة؟","Save schedule":"حفظ الجدول","Day":"اليوم","PDF files up to 20 MB.":"ملفات PDF حتى 20 ميجابايت.","Current PDF:":"ملف PDF الحالي:","Edit resource":"تعديل المصدر","New resource":"مصدر جديد","Edit announcement":"تعديل الإعلان","Delete announcement?":"هل تريد حذف الإعلان؟","Teacher graded":"تم التصحيح بواسطة المدرس","This question will not be auto-graded.":"لن يتم تصحيح هذا السؤال تلقائيًا.","Multiple choice":"اختيار من متعدد","True / False":"صح / خطأ","Short answer":"إجابة قصيرة","Long answer":"إجابة مقالية","Time limit (minutes)":"المدة (بالدقائق)","Questions":"الأسئلة","Add questions from the bottom":"أضف الأسئلة من الأسفل","Save exam":"حفظ الامتحان","Copy this link and send it to your students.":"انسخ هذا الرابط وأرسله إلى طلابك.","Ready to start?":"هل أنت جاهز للبدء؟","Full Screen & Start Exam":"ملء الشاشة وبدء الامتحان","Write your answer on paper, then take a clear photo.":"اكتب إجابتك على ورقة ثم التقط صورة واضحة لها.","Submit Exam":"تسليم الامتحان","EXAM UNAVAILABLE":"الامتحان غير متاح","EXAM LOCKED":"الامتحان مقفول","Your answers were not deleted. A Teacher can unlock this attempt from Submissions.":"لم يتم حذف إجاباتك. يمكن للمدرس فتح هذه المحاولة من قسم التسليمات.","Submitted successfully":"تم التسليم بنجاح","MANUAL GRADING":"تصحيح يدوي","Grade Answer":"تصحيح الإجابة","Student answer":"إجابة الطالب","Correct Answer":"الإجابة الصحيحة","Write the correct answer. This will be shown to the student.":"اكتب الإجابة الصحيحة. ستظهر للطالب.","Save as Incorrect":"حفظ كإجابة خاطئة","Exam Security Log":"سجل أمان الامتحان","Recorded":"تم التسجيل","No security events were recorded for this attempt.":"لم يتم تسجيل أي أحداث أمنية لهذه المحاولة.","Delete Submission":"حذف التسليم","Screenshot attempts:":"محاولات التقاط الشاشة:","Security events:":"أحداث الأمان:","No submissions yet.":"لا توجد تسليمات حتى الآن.","Class members":"أفراد الفصل","Lessons and materials":"الدروس والمواد","Class timetable":"جدول الفصل","Account and preferences":"الحساب والتفضيلات","B4 development team":"فريق تطوير B4","Open management":"فتح الإدارة","Test Notification":"إشعار تجريبي","Google":"Google","One-time account link":"رابط حساب لمرة واحدة","Copy link":"نسخ الرابط","Reset Password":"إعادة تعيين كلمة المرور","Change Password":"تغيير كلمة المرور","End Session":"إنهاء الجلسة","Create, copy and revoke B4 access keys.":"إنشاء مفاتيح دخول B4 ونسخها وإلغاء تفعيلها.","Activation keys":"مفاتيح التفعيل","ACCESS CONTROL":"التحكم في الوصول","ACTIVATION KEY":"مفتاح التفعيل","No activation keys yet.":"لا توجد مفاتيح تفعيل حتى الآن.","Assign badge":"تعيين شارة","Remove From":"إزالة من","Edit badge":"تعديل الشارة","New badge":"شارة جديدة","Manage admin access":"إدارة صلاحيات المشرف","Grant to a person":"منح الصلاحية لشخص","Save admin permissions":"حفظ صلاحيات الإدارة","Message content":"محتوى الرسالة","Additional details":"تفاصيل إضافية","Historical log":"سجل قديم","LOG DETAILS":"تفاصيل السجل","Developers":"المطورون","Title, name, photo, profile link and custom information.":"المسمى والاسم والصورة ورابط الملف الشخصي والمعلومات المخصصة.","Open profile ↗":"فتح الملف الشخصي ↗","Link (optional)":"رابط (اختياري)","PDF (optional)":"ملف PDF (اختياري)","Announcement":"إعلان","Edit message":"تعديل الرسالة","Reply":"رد","Edit":"تعديل","Delete":"حذف","Save":"حفظ","Send":"إرسال","or":"أو"
});


Object.assign(UI_AR,{
"Search...":"ابحث...","Search everything":"ابحث في كل شيء","Open navigation menu":"فتح قائمة التنقل","Menu":"القائمة","Install App":"تثبيت التطبيق","CLASS":"الفصل","Dashboard":"الرئيسية","Exam Center":"مركز الامتحانات","Class Chat":"شات الفصل","Teacher Chat":"شات المدرسين","Admin Center":"مركز الإدارة","Teacher Center":"مركز المدرس","Settings":"الإعدادات","Report Bug":"الإبلاغ عن مشكلة","Developers":"المطورون","Log out":"تسجيل الخروج","Login":"تسجيل الدخول","Activation Key":"مفتاح التفعيل","امتحني شكرا":"امتحني شكرا","Light mode":"الوضع الفاتح","Dark mode":"الوضع الداكن","English":"الإنجليزية","Arabic":"العربية","Administrator — all permissions":"مدير — كل الصلاحيات","Super Admin":"المشرف الأعلى","Class role":"دور الفصل","System access":"صلاحية النظام","General":"عام","ONLINE":"متصل","View":"عرض","Open AI":"فتح مساعد B4","No announcements.":"لا توجد إعلانات حتى الآن.","No subjects.":"لا توجد مواد حتى الآن.","No resources.":"لا توجد مصادر حتى الآن.","No exams.":"لا توجد امتحانات حتى الآن.","No developers added yet.":"لم تتم إضافة مطورين حتى الآن.","Loading B4":"جارٍ تحميل B4","No exam activity yet.":"لا توجد أنشطة امتحانات حتى الآن.","No activity yet.":"لا توجد أنشطة حتى الآن.","No reports yet":"لا توجد بلاغات حتى الآن","New bug reports will appear here.":"ستظهر البلاغات الجديدة هنا.","Main Dev":"المطور الرئيسي","Frontend Developer":"مطور الواجهة الأمامية","No file attached":"لا يوجد ملف مرفق","No file selected":"لم يتم اختيار ملف","No items yet.":"لا توجد عناصر حتى الآن.","No student submissions yet.":"لا توجد تسليمات من الطلاب حتى الآن.","No one has this badge":"لا أحد يمتلك هذه الشارة","No accounts found.":"لم يتم العثور على حسابات.","No activation keys yet.":"لا توجد مفاتيح تفعيل حتى الآن.","No submissions yet.":"لا توجد تسليمات حتى الآن.","Save changes":"حفظ التغييرات","Create account":"إنشاء حساب","Forgot my password":"نسيت كلمة المرور","Continue with Google":"المتابعة باستخدام Google","Forgot password?":"نسيت كلمة المرور؟","or":"أو","Replying to":"الرد على","message":"رسالة","Not sent":"لم يتم الإرسال","Seen by everyone":"تمت مشاهدته من الجميع","Delivered to everyone":"تم تسليمه للجميع","Sent":"تم الإرسال","New notification":"إشعار جديد","The website is currently available to everyone.":"الموقع متاح حاليًا للجميع.","Visitors are blocked. Super Admin access remains available.":"تم منع دخول الزوار. يظل دخول المشرف الأعلى متاحًا.","Site is Locked":"الموقع مقفول","Site is Open":"الموقع مفتوح","Visitor message":"رسالة الزوار","Lock message":"رسالة القفل","Open link ↗":"فتح الرابط ↗","Open profile ↗":"فتح الملف الشخصي ↗","Open file ↗":"فتح الملف ↗","Current file:":"الملف الحالي:","No file":"لا يوجد ملف","General":"عام","Standard":"عادي","Unknown user":"مستخدم غير معروف","Unnamed account":"حساب بدون اسم","Unknown error":"خطأ غير معروف","Could not send the verification code":"تعذّر إرسال رمز التحقق","Enter your Gmail address":"أدخل عنوان Gmail الخاص بك","Please log in first":"من فضلك سجّل الدخول أولًا","Could not open the install prompt":"تعذّر فتح نافذة التثبيت","Website temporarily locked":"الموقع مغلق مؤقتًا","Exam unlocked — press Full Screen to continue.":"تم فتح الامتحان — اضغط على ملء الشاشة للمتابعة.","Your exam has been unlocked":"تم فتح امتحانك","All notifications marked as read ✓":"تم تحديد كل الإشعارات كمقروءة ✓","Read notifications deleted":"تم حذف الإشعارات المقروءة"
});

Object.assign(UI_AR,{
"My results":"نتائجي","My results ":"نتائجي","Report bug":"الإبلاغ عن مشكلة","Every exam you sat, with the grade you got.":"كل امتحان دخلته ودرجتك فيه.","No exams yet":"مفيش امتحانات لحد دلوقتي","Any exam you open appears here with its grade.":"أي امتحان تدخله هيظهر هنا بدرجته.","In progress":"شغال دلوقتي","Locked":"مقفول","Waiting For Correct":"في انتظار التصحيح","Graded":"مصحح","View answers":"شوف الإجابات","Continue exam":"كمّل الامتحان","Open exam":"افتح الامتحان","Waiting for correction":"في انتظار التصحيح","points":"درجة","What went wrong?":"إيه المشكلة اللي قابلتك؟","Describe the problem and the steps you took.":"اكتب التفاصيل والخطوات اللي عملتها.","Problem description":"وصف المشكلة","Attach images or videos":"إرفاق صور أو فيديوهات","Optional • Up to 5 files • 15 MB per file":"اختياري • حتى 5 ملفات • 15 ميجابايت للملف","Submit report":"إرسال البلاغ","No files selected":"لم يتم اختيار ملفات","Your report has been received":"وصلنا بلاغك","Thanks for helping us improve the site.":"شكرًا لمساعدتك في تحسين الموقع.","Report bug ":"الإبلاغ عن مشكلة","Reports":"البلاغات","User reports sent from the site.":"البلاغات اللي المستخدمين بيبعتها من الموقع.","No reports yet.":"لا توجد بلاغات حتى الآن.","Resolved":"تم الحل","In progress ":"قيد المعالجة","Open ":"مفتوح"
});

Object.assign(UI_AR,{
"Developers":"المطورون","The people behind امتحني شكرا.":"الناس اللي بيعملوا امتحني شكرا.","Joined":"انضم","Profile":"الملف الشخصي","Team member":"عضو الفريق","No link yet":"لا يوجد رابط","Choose a photo and crop it":"اختر صورة واقصها","Photo ready":"الصورة جاهزة كده","Adjust":"تعديل القص","Crop the photo":"اقص الصورة","Use photo":"استخدم الصورة","No developers yet":"لا يوجد مطورون بعد","The team shows up here as soon as it is added.":"الفريق هيظهر هنا أول ما يتضاف.","Add developer":"إضافة مطور","Edit developer":"تعديل مطور","Title / Role":"المسمى / الدور","Title / Role 2":"المسمى / الدور 2","Profile / Discord / GitHub link":"رابط الملف الشخصي / Discord / GitHub","Save developer":"حفظ","Open profile ↗":"فتح الملف الشخصي ↗","The people behind the site":"الناس اللي بيعملوا الموقع","Name, title, photo and profile link. What you add here appears on the Developers page.":"الاسم والمسمى والصورة والرابط. اللي تضيفه هنا يظهر في صفحة المطورين.","The people behind the site, shown on the Developers page.":"الناس اللي بيعملوا الموقع، بيظهروا في صفحة المطورين.","Photo":"الصورة"
});

Object.assign(UI_AR,{
"Home": "الرئيسية",
"My exams": "امتحاناتي",
"My results": "نتائجي",
"Admin center": "مركز الإدارة",
"Report bug": "الإبلاغ عن مشكلة",
"Developers": "المطورون",
"Settings": "الإعدادات",
"Exams": "الامتحانات",
"More": "المزيد",
"Beta Version": "نسخة تجريبية",
"Menu": "القائمة",
"Open navigation menu": "فتح قائمة التنقل",
"Active": "متاح",
"Super Admin": "المشرف الأعلى",
"CLASS": "الفصل",
"Create an exam and share one link. Anyone with the link types their name and takes it - no account needed.": "اعمل امتحان وشارك لينك واحد. أي حد عنده اللينك يكتب اسمه ويدخل الامتحان، من غير حساب.",
"Take an exam": "ادخل امتحان",
"Open the link your examiner sent you, or type the exam code.": "افتح اللينك اللي المستر بعتهولك، أو اكتب كود الامتحان.",
"Exam code": "كود الامتحان",
"Create exams": "اعمل امتحانات",
"Create Your Exam and Share it": "اعمل امتحانك وشاركه",
"Sign in to build exams, share them and see every submission and score.": "سجّل دخولك عشان تعمل امتحانات وتشاركها وتشوف كل تسليم ودرجته.",
"Create Exam": "اعمل امتحان",
"＋ New exam": "＋ امتحان جديد",
"⌘ Developers": "⌘ المطورون",
"No exams yet. Create your first one.": "مفيش امتحانات لسه. اعمل أول واحد.",
"Create an exam, share its link, and review what comes back.": "اعمل امتحان، شارك لينكه، وراجع اللي رجع.",
"e.g. K7QM3P": "مثال: K7QM3P",
"Exam activity · Live · Tap any log for details": "نشاط الامتحانات · مباشر · دوس على أي سجل للتفاصيل",
"Overview": "نظرة عامة",
"Accounts": "الحسابات",
"Submissions": "التسليمات",
"Reports": "البلاغات",
"Logs": "السجلات","Every action recorded on the site, newest first.":"كل إجراء اتسجل على الموقع، الأحدث الأول.",
"Every account, exam and submission on the site.": "كل الحسابات والامتحانات والتسليمات على الموقع.",
"admin": "مشرف",
"open now": "شغال دلوقتي",
"finished": "خلص",
"Codes sent (24h)": "أكواد اتبعتت (24 ساعة)",
"WhatsApp verification": "تأكيد واتساب",
"Jump to": "روح لـ",
"Last 24 hours": "آخر 24 ساعة",
"Open activity": "افتح النشاط",
"events": "أحداث",
"activity": "نشاط",
"accounts": "حسابات",
"exams": "امتحانات",
"attempts": "محاولات",
"recent actions": "آخر الإجراءات",
"Every user and admin account.": "كل حسابات المستخدمين والمشرفين.",
"Every exam on the site, whoever made it.": "كل امتحان على الموقع، مهما كان صاحبه.",
"Every attempt, newest first.": "كل المحاولات، الأحدث الأول.",
"What happened on the site, newest first.": "اللي حصل على الموقع، الأحدث الأول.",
"User reports sent from the site.": "بلاغات المستخدمين اللي اتبعتت من الموقع.",
"Account": "الحساب",
"Phone": "الرقم",
"Role": "الدور",
"Owner": "صاحب الامتحان",
"Created": "اتعمل",
"Taker": "الطالب",
"Score": "الدرجة",
"Started": "بدأ",
"Submitted": "اتسلّم",
"When": "إمتى",
"Who": "مين",
"Action": "الإجراء",
"Target": "الهدف",
"End session": "إنهاء الجلسة",
"Nothing recorded yet.": "مفيش حاجة متسجلة لسه.",
"Delete Submission": "حذف التسليم",
"OPEN": "مفتوح",
"IN PROGRESS": "قيد المعالجة",
"RESOLVED": "تم الحل",
"ACTIVE": "نشط",
"ADMIN": "مشرف",
"CREATOR": "مستخدم",
"TAKER": "طالب",
"DEVELOPER": "مطور",
"NEW EXAM": "امتحان جديد",
"DRAFT": "مسودة",
"CLOSED": "مقفول",
"SUBMITTED": "اتسلّم",
"STARTED": "بدأ",
"LOCKED": "مقفول",
"REVIEWED": "اتصحح",
"SUPER ADMIN • SYSTEM": "المشرف الأعلى • النظام",
"Not linked": "غير مربوط",
"LOGIN": "تسجيل دخول",
"LOGOUT": "تسجيل خروج",
"SIGNUP": "حساب جديد",
"SESSION ENDED": "جلسة انتهت",
"SESSION_ENDED": "جلسة انتهت",
"EXAM CREATED": "امتحان اتعمل",
"EXAM_CREATED": "امتحان اتعمل",
"EXAM UPDATED": "امتحان اتعدل",
"EXAM_UPDATED": "امتحان اتعدل",
"EXAM DELETED": "امتحان اتمسح",
"EXAM_DELETED": "امتحان اتمسح",
"EXAM SUBMITTED": "امتحان اتسلّم",
"EXAM_SUBMITTED": "امتحان اتسلّم",
"EXAM LOCKED": "امتحان اتقفل",
"EXAM_LOCKED": "امتحان اتقفل",
"EXAM UNLOCKED": "امتحان اتفتح",
"EXAM_UNLOCKED": "امتحان اتفتح",
"EXAM SUBMISSION DELETED": "تسليم اتمسح",
"EXAM_SUBMISSION_DELETED": "تسليم اتمسح",
"BUG REPORT CREATED": "بلاغ جديد",
"BUG_REPORT_CREATED": "بلاغ جديد",
"BUG REPORT DELETED": "بلاغ اتمسح",
"BUG_REPORT_DELETED": "بلاغ اتمسح",
"BUG REPORT STATUS CHANGED": "حالة بلاغ اتغيرت",
"BUG_REPORT_STATUS_CHANGED": "حالة بلاغ اتغيرت",
"DEVELOPER CREATED": "مطور اتضاف",
"DEVELOPER_CREATED": "مطور اتضاف",
"DEVELOPER UPDATED": "مطور اتعدل",
"DEVELOPER_UPDATED": "مطور اتعدل",
"DEVELOPER DELETED": "مطور اتمسح",
"DEVELOPER_DELETED": "مطور اتمسح",
"DEVELOPER BANNER UPDATED": "بانر المطورين اتعدل",
"DEVELOPER_BANNER_UPDATED": "بانر المطورين اتعدل",
"ACCOUNT CREATED": "حساب اتعمل",
"ACCOUNT_CREATED": "حساب اتعمل",
"ACCOUNT DELETED": "حساب اتمسح",
"ACCOUNT_DELETED": "حساب اتمسح",
"PERMISSIONS CHANGED": "صلاحيات اتغيرت",
"PERMISSIONS_CHANGED": "صلاحيات اتغيرت",
"GRADE UPDATED": "تصحيح اتعدل",
"GRADE_UPDATED": "تصحيح اتعدل",
"WHATSAPP PAIRED": "واتساب اتربط",
"WHATSAPP_PAIRED": "واتساب اتربط",
"system": "النظام",
"Before you start": "قبل ما تبدأ",
"Stay on this screen. If you leave, your attempt locks and your examiner has to unlock it. Your answers save as you type.": "خليك في الشاشة دي. لو خرجت، محاولتك هتتقفل ولازم صاحب الامتحان يفتحها. إجاباتك بتتحفظ وانت بتكتب.",
"Your name": "اسمك",
"Start exam": "ابدأ الامتحان",
"How it works": "إزاي بيشتغل",
"MCQ and True/False are graded automatically.": "الاختيار من متعدد وصح/غلط بيتصححوا لوحدهم.",
"Short and Long answers are marked by your examiner.": "الإجابات القصيرة والطويلة بيصححها صاحب الامتحان.",
"Your result appears as soon as you submit.": "نتيجتك بتظهر أول ما تسلّم.",
"Full name": "الاسم بالكامل",
"Prepare Exam": "تجهيز الامتحان",
"Enter Full Screen before starting your attempt.": "ادخل ملء الشاشة قبل ما تبدأ.",
"Press the button below to show the exam in Full Screen. Close any floating windows and leave Split Screen before continuing.": "دوس الزرار اللي تحت عشان الامتحان يفتح في ملء الشاشة. اقفل أي نافذة عايمة واطلع من تقسيم الشاشة قبل ما تكمل.",
"Ready to start?": "جاهز تبدأ؟",
"EXAM CENTER": "مركز الامتحانات",
"Take Exam": "ادخل الامتحان",
"Your answer": "إجابتك",
"Write your long answer here…": "اكتب إجابتك الطويلة هنا…",
"Or send a photo of your handwritten answer": "أو ابعت صورة لإجابتك المكتوبة بخط إيدك",
"Open camera & take photo": "افتح الكاميرا وصوّر",
"No photo uploaded yet": "مفيش صورة اترفعت لسه",
"Your answers are saved when you submit the exam. Short and Long answers will be reviewed by the teacher.": "إجاباتك بتتحفظ لما تسلّم الامتحان. الإجابات القصيرة والطويلة هيراجعها صاحب الامتحان.",
"True": "صح",
"False": "غلط",
"No time limit": "من غير وقت محدد",
"Time left": "الوقت الباقي",
"Time is up": "الوقت خلص",
"Submit exam": "سلّم الامتحان",
"Submit": "تسليم",
"Skip": "تخطي",
"Next": "التالي",
"Previous": "السابق",
"Review what you submitted and what was marked correct or incorrect.": "راجع اللي سلّمته وإيه اللي اتصحح صح أو غلط.",
"No answer": "مفيش إجابة",
"Teacher answer": "إجابة المستر",
"Correct — no correction needed": "صح، مش محتاج تصحيح",
"Wrong answer": "إجابة غلط",
"Correct answer": "الإجابة الصح",
"Your answer:": "إجابتك:",
"Points": "الدرجة",
"View answers": "شوف الإجابات",
"Continue exam": "كمّل الامتحان",
"Open exam": "افتح الامتحان",
"Exam Closed": "الامتحان مقفول",
"Exam Already Open": "الامتحان مفتوح بالفعل",
"This attempt is active on another device.": "المحاولة دي شغالة على جهاز تاني.",
"Edit exam": "تعديل الامتحان",
"Title": "العنوان",
"Description": "الوصف",
"Deadline": "الموعد النهائي",
"Time limit (minutes)": "مدة الامتحان (دقايق)",
"Questions": "الأسئلة",
"Add questions from the bottom": "ضيف الأسئلة من تحت",
"Set correct": "حدد الصح",
"＋ Add question": "＋ ضيف سؤال",
"Write the question...": "اكتب السؤال...",
"Option A": "اختيار أ",
"Option B": "اختيار ب",
"Option C": "اختيار ج",
"Option D": "اختيار د",
"Optional": "اختياري",
"Increase value": "زيادة",
"Decrease value": "تقليل",
"Remove": "شيل",
"Type": "النوع",
"Choose date": "اختار تاريخ",
"Classic": "عادي",
"Timed": "بالوقت",
"Exam Link": "لينك الامتحان",
"Copy this link and send it to your students.": "انسخ اللينك ده وابعته للطلبة.",
"Exam link copied ✓": "لينك الامتحان اتنسخ ✓",
"Confirm action": "تأكيد الإجراء",
"Confirm": "تأكيد",
"Cancel": "إلغاء",
"Done": "تم",
"Close": "قفل",
"Delete this developer?": "حذف المطور ده؟",
"Delete report": "حذف البلاغ",
"Could not load the sender": "مش قادر أجيب بيانات المرسل",
"WhatsApp sender": "مرسل واتساب",
"The number that sends the codes.": "الرقم اللي بيبعت الأكواد.",
"Sender": "المرسل",
"Connected": "متصل",
"Not connected": "غير متصل",
"Paired, reconnecting": "متربط، بيحاول يتوصل تاني",
"Provider:": "المزود:",
"Number:": "الرقم:",
"Refresh": "تحديث",
"Stub sender: codes are logged, nothing leaves the machine.": "مرسل تجريبي: الأكواد بتتكتب في لوج السيرفر بس، مفيش حاجة بتطلع.",
"This provider only writes codes to the server log, nothing is sent to WhatsApp. Set WHATSAPP_PROVIDER=baileys and WHATSAPP_PHONE in .env to send for real.": "المزود ده بيكتب الأكواد في لوج السيرفر بس، مفيش حاجة بتتبعت على واتساب. حط WHATSAPP_PROVIDER=baileys و WHATSAPP_PHONE في .env عشان يبعت فعلاً.",
"Pair a number": "اربط رقم",
"Pairing is done once. Scan a QR code from WhatsApp, or ask for a pairing code to type.": "الربط مرة واحدة. امسح QR من واتساب، أو اطلب كود تكتبه.",
"Show QR code": "وريني QR",
"Use a pairing code": "استخدم كود الربط",
"Pair WhatsApp": "ربط واتساب",
"Getting a QR code from WhatsApp…": "بجيب QR من واتساب…",
"Scan this code": "امسح الكود ده",
"WhatsApp pairing QR code": "كود QR لربط واتساب",
"Open WhatsApp on the number you want to link.": "افتح واتساب على الرقم اللي عايز تربطه.",
"Settings → Linked devices → Link a device.": "الإعدادات ← الأجهزة المرتبطة ← ربط جهاز.",
"Point the phone camera at the code above.": "وجّه كاميرا الموبايل على الكود اللي فوق.",
"The code is replaced every few seconds. If it stops working, press Refresh.": "الكود بيتغير كل شوية. لو وقف، دوس تحديث.",
"Use a pairing code instead": "استخدم كود الربط بدلًا من كده",
"Use a QR code instead": "استخدم QR بدلًا من كده",
"This number is already connected. There is nothing to scan.": "الرقم ده متصل بالفعل. مفيش حاجة تمسحها.",
"Could not get a QR code": "مش قادر أجيب كود QR",
"Check that WHATSAPP_PROVIDER=baileys and WHATSAPP_PHONE are set in .env, then read the server log for the reason.": "اتأكد إن WHATSAPP_PROVIDER=baileys و WHATSAPP_PHONE متظبطين في .env، وبص على لوج السيرفر تعرف السبب.",
"Pairing code": "كود الربط",
"Copy code": "انسخ الكود",
"Copied ✓": "اتنسخ ✓",
"Settings → Linked devices → Link with phone number.": "الإعدادات ← الأجهزة المرتبطة ← الربط برقم الموبايل.",
"Type the code above. It expires after a few minutes.": "اكتب الكود اللي فوق. بيخلص بعد كام دقيقة.",
"This number is already paired. There is nothing to type.": "الرقم ده متربط بالفعل. مفيش حاجة تكتبها.",
"Could not start pairing": "مش قادر أبدأ الربط",
"Could not get the QR code": "مش قادر أجيب كود QR",
"the number": "الرقم",
"A code was just sent to this number. Give it a moment before asking for another one.": "الكود اتبعت للرقم ده حالًا. استنى شوية قبل ما تطلب واحد تاني.",
"Account is not active": "الحساب مش مفعّل",
"Account not found": "الحساب مش موجود",
"Add at least one question": "ضيف سؤال واحد على الأقل",
"Add at least one valid question": "ضيف سؤال صحيح واحد على الأقل",
"Authentication check failed": "فشل التحقق من الهوية",
"Authorization check failed": "فشل التحقق من الصلاحية",
"Choose a banner image first": "اختار صورة بانر الأول",
"Choose a photo first": "اختار صورة الأول",
"Correct answer must be one of the MCQ options": "الإجابة الصح لازم تكون واحدة من اختيارات السؤال",
"Could not change the password": "مش قادر أغيّر كلمة السر",
"Could not check the code": "مش قادر أتأكد من الكود",
"Could not create the account": "مش قادر أعمل الحساب",
"Could not delete this exam submission": "مش قادر أحذف التسليم ده",
"Could not load class data": "مش قادر أجيب بيانات الفصل",
"Could not load exam logs": "مش قادر أجيب سجلات الامتحانات",
"Could not load the exam mode": "مش قادر أجيب نظام وقت الامتحان",
"Could not load the numbers": "مش قادر أجيب الأرقام",
"Could not lock this exam attempt": "مش قادر أقفل المحاولة دي",
"Could not move to the next question": "مش قادر أنقل للسؤال اللي بعده",
"Could not record exam security event": "مش قادر أسجل حدث أمان الامتحان",
"Could not save exam answers": "مش قادر أحفظ إجابات الامتحان",
"Could not save notification settings": "مش قادر أحفظ إعدادات الإشعارات",
"Could not save the exam mode": "مش قادر أحفظ نظام وقت الامتحان",
"Could not send the code": "مش قادر أبعت الكود",
"Could not send the code right now. Try again in a moment.": "مش قادر أبعت الكود دلوقتي. جرب تاني بعد شوية.",
"Could not send the report": "مش قادر أبعت البلاغ",
"Could not start this exam": "مش قادر أبدأ الامتحان ده",
"Could not submit the exam": "مش قادر أسلّم الامتحان",
"Could not sync the Exam Center": "مش قادر أزامن مركز الامتحانات",
"Could not unlock this exam attempt": "مش قادر أفتح المحاولة دي",
"Current password is incorrect": "كلمة السر الحالية غلط",
"Database connection failed": "فشل الاتصال بقاعدة البيانات",
"Deadline must be after start time": "الموعد النهائي لازم يكون بعد وقت البداية",
"Deadline must be after the current time": "الموعد النهائي لازم يكون بعد الوقت الحالي",
"Developer name is required": "اسم المطور مطلوب",
"Developer not found": "المطور مش موجود",
"Display name is too short": "الاسم قصير جدًا",
"Enter a valid email address or leave it empty": "اكتب بريد صحيح أو سيبه فاضي",
"Enter your WhatsApp number with the country code": "اكتب رقم واتسابك مع كود الدولة",
"Enter your phone, username or email": "اكتب رقمك أو اسم المستخدم أو بريدك",
"Exam already submitted": "الامتحان اتسلّم بالفعل",
"Exam attempt is locked or no longer editable": "المحاولة مقفولة أو مش قابلة للتعديل",
"Exam attempt is not active": "المحاولة مش شغالة",
"Exam attempt not found": "المحاولة مش موجودة",
"Exam draft is too large": "مسودة الامتحان كبيرة جدًا",
"Exam has not been submitted yet": "الامتحان ما اتسلّمش لسه",
"Exam is active on another device": "الامتحان شغال على جهاز تاني",
"Exam is locked. The exam owner must unlock it before submission.": "الامتحان مقفول. صاحب الامتحان لازم يفتحه قبل التسليم.",
"Exam not found": "الامتحان مش موجود",
"Exam state changed. Please reopen the Exam Center.": "حالة الامتحان اتغيرت. افتح مركز الامتحانات تاني.",
"Exam title and questions are required": "عنوان الامتحان والأسئلة مطلوبين",
"Exam title is required": "عنوان الامتحان مطلوب",
"Give every question a time between 1 and 60 minutes": "حدد لكل سؤال وقت بين دقيقة و60 دقيقة",
"Invalid account": "حساب غير صالح",
"Invalid answers": "إجابات غير صالحة",
"Invalid deadline": "موعد غير صالح",
"Invalid developer": "مطور غير صالح",
"Invalid exam": "امتحان غير صالح",
"Invalid exam draft": "مسودة غير صالحة",
"Invalid exam id": "رقم امتحان غير صالح",
"Invalid exam or device session": "جلسة امتحان أو جهاز غير صالحة",
"Invalid grading request": "طلب تصحيح غير صالح",
"Invalid notification": "إشعار غير صالح",
"Invalid or duplicate question id. Reload the exam and try again.": "رقم سؤال غير صالح أو مكرر. اعمل تحديث للامتحان وجرب تاني.",
"Invalid push subscription": "اشتراك إشعارات غير صالح",
"Invalid report": "بلاغ غير صالح",
"Invalid report status": "حالة بلاغ غير صالحة",
"Invalid security event": "حدث أمان غير صالح",
"Invalid submission": "تسليم غير صالح",
"Keep the bio and the stack under 300 characters": "خلي الوصف والمهارات أقل من 300 حرف",
"Keep the name and titles under 120 characters": "خلي الاسم والمسميات أقل من 120 حرف",
"Login required": "لازم تسجل دخول",
"Long-answer question not found": "سؤال الإجابة الطويلة مش موجود",
"MCQ needs at least two options": "سؤال الاختيار من متعدد محتاج اختيارين على الأقل",
"New password must be at least 8 characters": "كلمة السر الجديدة لازم تكون 8 حروف على الأقل",
"No account uses that number, username or email": "مفيش حساب بالرقم أو اسم المستخدم أو البريد ده",
"No exam matches that code": "مفيش امتحان بالكود ده",
"No exam submission yet": "مفيش تسليم للامتحان ده لسه",
"Not logged in": "مش مسجل دخول",
"Only Short and Long answers can be manually graded": "الإجابات القصيرة والطويلة بس هي اللي بتتصحح يدوي",
"Only Super Admin can delete a Super Admin account": "المشرف الأعلى بس هو اللي يقدر يحذف حساب مشرف أعلى",
"Only Super Admin can delete exam submissions": "المشرف الأعلى بس هو اللي يقدر يحذف التسليمات",
"Only exam creators can do that": "منشئي الامتحانات بس هما اللي يقدروا يعملوا كده",
"Only image and video attachments are allowed": "الصور والفيديوهات بس هي المسموح بيها",
"Only the exam owner can grade submissions": "صاحب الامتحان بس هو اللي يصحح التسليمات",
"Only the exam owner can unlock this attempt": "صاحب الامتحان بس هو اللي يفتح المحاولة دي",
"Password must be at least 8 characters": "كلمة السر لازم تكون 8 حروف على الأقل",
"Permission check failed": "فشل التحقق من الصلاحية",
"Permission denied": "مفيش صلاحية",
"Please describe the problem in 10 to 5000 characters": "اكتب وصف المشكلة في 10 لـ 5000 حرف",
"Please enter the correct answer": "اكتب الإجابة الصح",
"Please sign in again": "سجّل الدخول تاني",
"Please take or choose a photo": "صوّر أو اختار صورة",
"Push notifications are not configured on the server": "الإشعارات مش متظبطة على السيرفر",
"Question answer not found": "إجابة السؤال مش موجودة",
"Report not found": "البلاغ مش موجود",
"Request a new code": "اطلب كود جديد",
"Session expired": "الجلسة انتهت",
"Session expired. Please log in again": "الجلسة انتهت. سجّل الدخول تاني",
"Some removed questions already have student answers. Keep those questions in the exam to preserve submissions.": "فيه أسئلة اتشالت ليها إجابات طلبة. سيبها في الامتحان عشان التسليمات متضيعش.",
"Student did not submit an answer": "الطالب ما سلّمش إجابة",
"Submission not found": "التسليم مش موجود",
"Super Admin access required": "محتاج صلاحية المشرف الأعلى",
"That account has no WhatsApp number saved. Ask the site admin for help.": "الحساب ده مفيش رقم واتساب محفوظ. كلم مشرف الموقع.",
"That code has expired. Request a new one.": "الكود ده انتهى. اطلب واحد جديد.",
"That code is not correct": "الكود مش صح",
"That display name is already in use": "الاسم ده مستخدم بالفعل",
"That name has already submitted this exam": "الاسم ده سلّم الامتحان ده بالفعل",
"That number already has an account. Sign in instead.": "الرقم ده ليه حساب بالفعل. سجّل دخول بدل كده.",
"That username, email or number is already taken": "اسم المستخدم أو البريد أو الرقم ده مستخدم بالفعل",
"The WhatsApp sender is not connected yet, so codes cannot be sent. The site owner has to pair it once.": "مرسل واتساب مش متوصل لسه، فالأكواد مش هتتبعت. صاحب الموقع لازم يربطه مرة واحدة.",
"The database is empty and database/schema.sql was not found. Import it first: mysql -u USER -p DATABASE < database/schema.sql": "قاعدة البيانات فاضية وملف database/schema.sql مش موجود. استورده الأول.",
"The link must start with http:// or https://": "اللينك لازم يبدأ بـ http:// أو https://",
"The teacher grade was not saved": "درجة المستر ما اتحفظتش",
"The two passwords do not match": "كلمتا السر مش زي بعض",
"This attempt is no longer active": "المحاولة دي مش شغالة خلاص",
"This attempt is not locked": "المحاولة دي مش مقفولة",
"This exam does not use per-question timing": "الامتحان ده مش شغال بنظام وقت لكل سؤال",
"This exam is active on another device.": "الامتحان شغال على جهاز تاني.",
"This exam is already being opened for that name. Reload and try again.": "الامتحان بيتفتح للاسم ده دلوقتي. اعمل تحديث وجرب تاني.",
"This exam is already open on another device for that name. Continue on the device where it was started.": "الامتحان مفتوح على جهاز تاني بنفس الاسم. كمّل من الجهاز اللي بدأ عليه.",
"This exam is closed. You cannot start or submit it now.": "الامتحان مقفول. مش هتقدر تبدأه أو تسلّمه دلوقتي.",
"This exam is locked or no longer editable": "الامتحان مقفول أو مش قابل للتعديل",
"This exam is not open yet.": "الامتحان لسه مفتحش.",
"This number asked for too many codes. Try again in a few minutes.": "الرقم ده طلب أكواد كتير. جرب تاني بعد كام دقيقة.",
"Time is over. The exam was submitted automatically.": "الوقت خلص. الامتحان اتسلّم لوحده.",
"Too many attempts on that code. Request a new one.": "محاولات كتير على الكود ده. اطلب واحد جديد.",
"True/False questions must have TRUE or FALSE as the correct answer": "سؤال صح/غلط لازم تكون إجابته TRUE أو FALSE",
"Type your name before starting": "اكتب اسمك قبل ما تبدأ",
"Username: 3 to 32 characters, English letters, digits, underscore or hyphen only": "اسم المستخدم: من 3 لـ 32 حرف، حروف إنجليزي وأرقام و_ و- بس",
"Wrong number, username, email or password": "الرقم أو اسم المستخدم أو البريد أو كلمة السر غلط",
"You can only manage your own exams": "تقدر تدير امتحاناتك بس",
"You cannot delete your own account": "مش هتقدر تحذف حسابك",
"Request failed": "الطلب فشل",
"Could not load reports": "مش قادر أجيب البلاغات",
"Could not update the report": "مش قادر أحدّث البلاغ",
"Could not delete the report": "مش قادر أحذف البلاغ",
"Report updated ✓": "البلاغ اتحدّث ✓",
"Report deleted ✓": "البلاغ اتمسح ✓",
"Could not load activity": "مش قادر أجيب النشاط",
"Could not load the reports": "مش قادر أجيب البلاغات",
"Only Super Admin can delete reports": "المشرف الأعلى بس هو اللي يقدر يحذف البلاغات",
"Permanently delete this report and its attachments? This cannot be undone.": "حذف البلاغ ده نهائيًا مع مرفقاته؟ مفيش رجوع بعد كده.",
"Permanently delete this student submission and its saved answers? This cannot be undone.": "حذف تسليم الطالب ده وإجاباته نهائيًا؟ مفيش رجوع بعد كده.",
"Submission deleted ✓": "التسليم اتمسح ✓",
"Could not delete the submission": "مش قادر أحذف التسليم",
"Exam unlocked ✓": "الامتحان اتفتح ✓",
"Unlock this exam attempt for the student?": "تفتح محاولة الامتحان دي للطالب؟",
"Unlock this exam for the student? The student will receive a fresh attempt timer.": "تفتح الامتحان ده للطالب؟ هيدخل بوقت جديد.",
"Answer marked correct ✓": "الإجابة اتصححت صح ✓",
"Answer marked incorrect ✓": "الإجابة اتصححت غلط ✓",
"Write the correct answer": "اكتب الإجابة الصح",
"Question not found": "السؤال مش موجود",
"MANUAL GRADING": "تصحيح يدوي",
"Grade Answer": "صحح الإجابة",
"Correct Answer": "الإجابة الصح",
"Choose whether the student answer is correct. If it is incorrect, enter the correct answer so the student can see it.": "حدد إذا كانت إجابة الطالب صح. لو غلط، اكتب الإجابة الصح عشان الطالب يشوفها.",
"Write the correct answer. This will be shown to the student.": "اكتب الإجابة الصح. هتظهر للطالب.",
"Student answer": "إجابة الطالب",
"Mark correct": "صح",
"Mark incorrect": "غلط"
});
Object.assign(UI_AR,{"WhatsApp number": "رقم الواتساب", "Send code": "ابعت الكود", "I already have an account": "عندي حساب بالفعل", "Country code": "كود الدولة", "Attempts": "المحاولات", "Exam": "امتحان", "Enter the code": "اكتب الكود", "Your account": "حسابك", "Create account": "إنشاء حساب", "Sign in": "تسجيل الدخول", "Log in": "تسجيل الدخول", "Password": "كلمة السر", "New password": "كلمة السر الجديدة", "Current password": "كلمة السر الحالية", "Show password": "إظهار كلمة السر", "Hide password": "إخفاء كلمة السر", "Forgot password?": "نسيت كلمة السر؟", "Reset password": "إعادة تعيين كلمة السر", "Forgot my password": "نسيت كلمة السر", "Code": "الكود", "Verify": "تأكيد", "Continue": "كمّل", "Back": "رجوع", "Save": "حفظ", "Save changes": "حفظ التغييرات", "Email": "البريد الإلكتروني", "Name": "الاسم", "Display name": "الاسم الظاهر", "Search...": "ابحث...", "Search": "بحث", "Filter": "فلتر", "All": "الكل", "None": "مفيش", "Yes": "أهلًا", "No": "لأ", "We send a 4-digit code to your WhatsApp number to verify it. Your account is created after the code.": "بنبعت كود من 4 أرقام على واتساب للتأكيد. حسابك بيتعمل بعد الكود.", "Enter the 4-digit code we sent to your WhatsApp.": "اكتب الكود الـ4 أرقام اللي بعتناه على واتساب.", "Resend code": "ابعت الكود تاني", "Change number": "غيّر الرقم", "Wrong code. Try again.": "الكود غلط. جرب تاني.","EXAM NOT FOUND": "الامتحان مش موجود", "No exam has that code": "مفيش امتحان بالكود ده", "Check the link or the code your examiner gave you, then try again.": "راجع اللينك أو الكود اللي المدرس اداهولك وجرب تاني.","EXAM CLOSED": "الامتحان مقفول", "This exam is closed": "الامتحان مقفول", "It is past its end time, so nobody can start it now.": "وقته خلص، فمحدش يقدر يبدأه دلوقتي.","NOT OPEN YET": "لسه مفتحش", "This exam has not opened yet": "الامتحان لسه مفتحش", "Come back when your examiner says it is time.": "ارجع لما المدرس يقول إن الوقت جه.","COULD NOT OPEN": "مش قادر يفتح", "We could not load this exam": "مش قادرين نحمّل الامتحان", "Check your connection and try again.": "راجع اتصالك وجرب تاني.", "Try again": "جرب تاني","OPENING EXAM": "بنجهز الامتحان", "Opening exam…": "بنجهز الامتحان…", "One moment while we load it.": "لحظة واحدة بنحمّله.", "Your clock is frozen here": "وقتك متجمد هنا", "The clock is not running while you are out. When your examiner reopens the attempt you carry on from exactly this point.": "الوقت مش بيعدي وانت بره. لما المدرس يفتح المحاولة هتكمل من نفس اللحظة دي بالظبط.", "Active": "نشط", "ACTIVE": "نشط"});
// The sign-up and account forms were still English in Arabic mode: these are the
// labels and notes those screens show.
Object.assign(UI_AR,{
"Username": "اسم المستخدم",
"Confirm password": "تأكيد كلمة السر",
"Name (optional)": "الاسم (اختياري)",
"Email (optional)": "الإيميل (اختياري)",
"Number verified:": "تم تأكيد الرقم:",
"Enter your WhatsApp number": "اكتب رقم واتسابك",
"letters, digits, _ or -": "حروف إنجليزي وأرقام و _ و -",
"Dev code:": "كود التجربة:",
"Enter a username": "اكتب اسم المستخدم",
"Username updated": "تم تغيير اسم المستخدم",
"Could not change the username": "مش قادر أغيّر اسم المستخدم",
"Could not change the display name": "مش قادر أغيّر الاسم الظاهر",
"That email is already verified": "الإيميل ده متأكد بالفعل",
"Could not send the email": "مش عرفنا نبعت الرسالة",
"Could not unlink": "مش قادر أفك الربط",
"Google unlinked": "تم فك الربط",
"Unlink Google": "فك الربط",
"Unlink your Google account?": "تفك ربط حساب جوجل؟",
"You can change this once every 24 hours": "تقدر تغيّره مرة كل 24 ساعة"
});
// Exam-taking and result screens: the description line under the exam title and
// the submitted line under the score were still English in Arabic mode.
Object.assign(UI_AR,{
"Answer each question carefully. MCQ and True/False are auto-graded. Short and Long answers are reviewed by the teacher.": "اقرأ كل سؤال كويس. أسئلة الاختيار من متعدد وصح/غلط بتتصحح لوحدها، والأسئلة القصيرة والطويلة بيراجعها المدرس.",
"Your exam has been submitted.": "امتحانك اتسلّم.",
"Auto-submitted because the time limit ended.": "اتسلّم لوحده لأن الوقت خلص.",
"Overall correct answers": "الإجابات الصح",
"Not graded yet": "لسه ما اتصححش"
});
const UI_AR_KEYS=Object.keys(UI_AR).sort((a,b)=>b.length-a.length);
// Strings that carry a number or a name can't be listed one by one. Each pattern
// rewrites the whole node, never a fragment, for the same reason as above.
const UI_AR_PATTERNS=[
  [/^(\d+) \/ (\d+) correct$/,m=>m[1]+' / '+m[2]+' صح'],
  [/^(\d+) (?:report|reports)$/,m=>m[1]+' بلاغ'],
  [/^(\d+) (?:exam|exams)$/,m=>m[1]+' امتحان'],
  [/^(\d+) (?:account|accounts)$/,m=>m[1]+' حساب'],
  [/^(\d+) (?:attempt|attempts)$/,m=>m[1]+' محاولة'],
  [/^(\d+) (?:event|events)$/,m=>m[1]+' حدث'],
  [/^(\d+) (?:question|questions)$/,m=>m[1]+' سؤال'],
  [/^(\d+) admin$/,m=>m[1]+' مشرف'],
  [/^(\d+) open now$/,m=>m[1]+' شغال دلوقتي'],
  [/^(\d+) finished$/,m=>m[1]+' خلص'],
  [/^(\d+) (?:questions?) · (\d+) (?:minutes?)$/,m=>arCount(m[1],'سؤال واحد','سؤالين','أسئلة','سؤالًا')+' · '+arCount(m[2],'دقيقة واحدة','دقيقتين','دقائق','دقيقة')],
  [/^Question (\d+)$/,m=>'سؤال '+m[1]],
  [/^(\d+) recorded actions\. The Logs tab has the full list\.$/,m=>m[1]+' إجراء متسجل. تاب السجلات فيه القائمة الكاملة.'],
  [/^(.+) • Super Admin$/,m=>m[1]+' • المشرف الأعلى'],
  [/^(.+) · (ADMIN|CREATOR|TAKER|DEVELOPER|ACTIVE)$/i,m=>m[1]+' · '+({ADMIN:'مشرف',CREATOR:'مستخدم',TAKER:'طالب',DEVELOPER:'مطور',ACTIVE:'نشط'}[String(m[2]).toUpperCase()])],
  [/^(user|exam|bug_report|bug report|developer|attempt) #(\d+)$/,m=>({user:'مستخدم',exam:'امتحان','bug_report':'بلاغ','bug report':'بلاغ',developer:'مطور',attempt:'محاولة'}[m[1]])+' #'+m[2]],
  [/^(\d+) KB$/,m=>m[1]+' ك.ب'],
  [/^(\d+(?:\.\d+)?) MB$/,m=>m[1]+' م.ب'],
  [/^Overall correct answers \((\d+) \/ (\d+)\)$/,m=>'الإجابات الصح ('+m[1]+' / '+m[2]+')'],
  [/^Points Score \((\d+(?:\.\d+)?) \/ (\d+(?:\.\d+)?) points\)$/,m=>'مجموع الدرجات ('+m[1]+' / '+m[2]+' درجة)'],
  [/^MCQ & T\/F completion \((\d+) \/ (\d+)\)$/,m=>'إجابات الاختيار وصح/غلط ('+m[1]+' / '+m[2]+')'],
  [/^Opens (.+)$/,m=>'يفتح '+m[1]],
  [/^Closed (.+)$/,m=>'قفل '+m[1]],
];
function translateUiText(value){
  if(S.lang!=='ar'||!value)return value;
  const original=String(value);
  const trimmed=original.trim();
  const translated=UI_AR[trimmed];
  // Translate a complete UI text node only. Replacing fragments inside a sentence
  // can leave Arabic and English words glued together or corrupt user content.
  if(translated!==undefined)return original.replace(trimmed,translated);
  for(const [re,fn] of UI_AR_PATTERNS){
    const m=trimmed.match(re);
    if(m)return original.replace(trimmed,fn(m));
  }
  return original;
}
function translateAttrs(el){
  if(!el||el.nodeType!==1||!el.getAttribute)return;
  for(const attr of ['placeholder','title','aria-label']){
    const value=el.getAttribute(attr);
    if(value){const translated=translateUiText(value);if(translated!==value)el.setAttribute(attr,translated);}
  }
  if(el.matches?.('input[type="button"],input[type="submit"]')&&el.value){
    const translated=translateUiText(el.value);if(translated!==el.value)el.value=translated;
  }
}
function translateTextUnder(root){
  if(!root)return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())){
    const translated=translateUiText(node.nodeValue);
    if(translated!==node.nodeValue)node.nodeValue=translated;
  }
}
function translateUiElement(el){
  if(!el||el.nodeType!==1)return;
  // A whole screen or modal arrives as one inserted block, so its own attributes
  // and every text node below it are translated in one linear pass.
  const nodes=[el,...(el.querySelectorAll?el.querySelectorAll('*'):[])];
  for(const node of nodes)translateAttrs(node);
  translateTextUnder(el);
}
function applyArabicUiTranslations(root=document.body){
  if(S.lang!=='ar'||!root)return;
  const scope=root.nodeType===1?root:(root.parentElement||document.body);
  if(!scope)return;
  translateUiElement(scope);
}
const uiTranslationObserver=new MutationObserver(records=>{
  if(S.lang!=='ar')return;
  for(const record of records){
    if(record.type==='childList')record.addedNodes.forEach(node=>{
      if(node.nodeType===1)translateUiElement(node);
      else if(node.nodeType===3){const translated=translateUiText(node.nodeValue);if(translated!==node.nodeValue)node.nodeValue=translated;}
    });
    else if(record.type==='characterData'){
      const translated=translateUiText(record.target.nodeValue);
      if(translated!==record.target.nodeValue)record.target.nodeValue=translated;
    }else if(record.type==='attributes')translateUiElement(record.target);
  }
});
uiTranslationObserver.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']});

const PERMS=[['MANAGE_CHAT','Manage Chat / Moderate messages'],['MANAGE_ACCOUNTS','Manage Accounts'],['MANAGE_PERMISSIONS','Manage Permissions'],['VIEW_LOGS','View Logs'],['VIEW_ADMIN_CENTER','View Admin Center'],['MANAGE_STUDENTS','Manage Students'],['MANAGE_TEACHERS','Manage Teachers'],['MANAGE_ROLES','Manage Roles'],['MANAGE_ADMINS','Manage Admins'],['MANAGE_KEYS','Manage Activation Keys'],['MANAGE_BADGES','Manage Badges'],['MANAGE_SUBJECTS','Manage Subjects'],['MANAGE_SCHEDULE','Manage Schedule'],['MANAGE_ASSIGNMENTS','Manage Assignments'],['MANAGE_RESOURCES','Manage Resources / PDFs'],['MANAGE_EXAMS','Manage Exams'],['MANAGE_ANNOUNCEMENTS','Manage Announcements'],['MANAGE_TEACHER_CHAT','Teacher Chat'],['MANAGE_SITE','Manage Site'],['USE_AI','Use AI'],['MANAGE_DEVELOPERS','Manage Developers'],['MANAGE_REPORTS','Manage Bug Reports'],['VIEW_CLASS','View Class'],['ADMINISTRATOR','Administrator — ALL permissions']];
const api=async(path,opt={})=>{const r=await fetch(API+path,{credentials:'include',...opt,headers:{'Content-Type':'application/json',...(opt.headers||{})}});let d={};try{d=await r.json()}catch{}if(!r.ok){const error=new Error(d.error||d.message||'Request failed');error.status=r.status;throw error}const submittedForm=$('#modal form');if(submittedForm?.dataset.b4Submitted==='1')submittedForm.dataset.b4SubmitSucceeded='1';return d};
const toast=m=>{const e=document.createElement('div');e.className='toast';e.textContent=m;document.body.append(e);setTimeout(()=>e.remove(),2500)};
/* ===== Inline SVG UI icons (no emoji anywhere in the interface) ===== */
const UI_ICON_PATHS={
  palette:'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9.5" r="1.1"/><circle cx="15" cy="9.5" r="1.1"/><circle cx="9.5" cy="14.6" r="1.1"/><path d="M14.5 15.2a2.6 2.6 0 0 0 2.6 2.6h1.4"/>',
  contrast:'<circle cx="12" cy="12" r="9"/><path d="M12 3.2v17.6"/><path d="M12 3.2a8.8 8.8 0 0 1 0 17.6z" fill="currentColor" stroke="none"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/>',
  user:'<circle cx="12" cy="8.4" r="3.8"/><path d="M4.6 20.4a7.4 7.4 0 0 1 14.8 0"/>',
  bell:'<path d="M18 16.4V11a6 6 0 1 0-12 0v5.4L4 19.2h16z"/><path d="M9.6 21.8h4.8"/>',
  device:'<rect x="7" y="2.6" width="10" height="18.8" rx="2.6"/><path d="M11 18.4h2"/>',
  chat:'<path d="M20 15.4a2.6 2.6 0 0 1-2.6 2.6H8.2L4 21V6.6A2.6 2.6 0 0 1 6.6 4h10.8A2.6 2.6 0 0 1 20 6.6z"/>',
  users:'<circle cx="9.2" cy="8.2" r="3.2"/><path d="M3.2 20a6 6 0 0 1 12 0"/><path d="M16.2 5.6a3.2 3.2 0 0 1 0 5.8"/><path d="M17.6 14.4A5.4 5.4 0 0 1 20.8 19.6"/>',
  exam:'<rect x="5" y="3" width="14" height="18" rx="2.6"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  megaphone:'<path d="M4 10.2v3.6a1.2 1.2 0 0 0 1.2 1.2H7l7.2 4V5L7 9H5.2A1.2 1.2 0 0 0 4 10.2z"/><path d="M18 9.4a3.6 3.6 0 0 1 0 5.2"/>',
  check:'<path d="M5 12.6l4.4 4.4L19 7.4"/>',
  book:'<path d="M4.4 5.6A2.6 2.6 0 0 1 7 3h12v14.6H7a2.6 2.6 0 0 0-2.6 2.6z"/><path d="M4.4 20.2A2.6 2.6 0 0 1 7 17.6h12V21H7"/>',
  gear:'<path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l1.9-1.4-2-3.5-2.2.9a7.7 7.7 0 0 0-2.6-1.5L14.1 2H9.9l-.4 2.1a7.7 7.7 0 0 0-2.6 1.5l-2.2-.9-2 3.5 1.9 1.4a7.7 7.7 0 0 0 0 3l-1.9 1.4 2 3.5 2.2-.9a7.7 7.7 0 0 0 2.6 1.5l.4 2.1h4.2l.4-2.1a7.7 7.7 0 0 0 2.6-1.5l2.2.9 2-3.5z"/><circle cx="12" cy="12" r="3.1"/>',
  key:'<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14.4 14.4l2-2"/>',
  expand:'<path d="M4 9.4V4h5.4M20 9.4V4h-5.4M4 14.6V20h5.4M20 14.6V20h-5.4"/>',
  camera:'<path d="M4 8.6A2.6 2.6 0 0 1 6.6 6h1.7l1.3-2.2h4.8L15.7 6h1.7A2.6 2.6 0 0 1 20 8.6v8.8A2.6 2.6 0 0 1 17.4 20H6.6A2.6 2.6 0 0 1 4 17.4z"/><circle cx="12" cy="13" r="3.3"/>',
  lock:'<rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.6"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/>',
  unlock:'<rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.6"/><path d="M8 10.4V7.6a4 4 0 0 1 7.6-1.7"/>',
  warning:'<path d="M12 3.6l9 16.8H3z"/><path d="M12 9.6v4.6"/><circle cx="12" cy="17.4" r="1" fill="currentColor" stroke="none"/>',
  send:'<path d="M21 3L10.6 13.4"/><path d="M21 3l-6.9 18-3.5-7.6L3 9.9z"/>',
  logout:'<path d="M15 4.6h2.4A2.6 2.6 0 0 1 20 7.2v9.6a2.6 2.6 0 0 1-2.6 2.6H15"/><path d="M10.6 8l-4 4 4 4"/><path d="M6.6 12H16"/>',
  paperclip:'<path d="M20 11.4l-8.5 8.5a5 5 0 0 1-7.1-7.1l8.9-8.9a3.4 3.4 0 0 1 4.8 4.8l-8.9 8.9a1.9 1.9 0 0 1-2.7-2.7l8.2-8.2"/>'
};
function icon(name,cls){
  const path=UI_ICON_PATHS[name];
  if(!path)return '';
  return '<svg class="ui-ic'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+path+'</svg>';
}

let deferredInstallPrompt=null;
let b4InstallState='unknown';
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();
  deferredInstallPrompt=e;
  b4InstallState='available';
});
window.addEventListener('appinstalled',()=>{
  deferredInstallPrompt=null;
  b4InstallState='installed';
  toast('امتحني شكرا installed ✓');
});
function isB4Standalone(){
  return !!(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone===true ||
    String(document.referrer||'').startsWith('android-app://')
  );
}
async function detectB4Installed(){
  if(isB4Standalone())return true;
  // Avoid stale install flags: an uninstalled PWA can leave localStorage behind.
  try{
    if(typeof navigator.getInstalledRelatedApps==='function'){
      const apps=await navigator.getInstalledRelatedApps();
      if(Array.isArray(apps)&&apps.some(x=>x?.platform==='webapp')){
        return true;
      }
    }
  }catch{}
  return false;
}
function openInstallModal(state='ready'){
  const ar=S.lang==='ar';
  const installed=state==='installed';
  const unavailable=state==='unavailable';
  const title=installed?(ar?'امتحني شكرا مثبت بالفعل':'امتحني شكرا is already installed'):(ar?'تثبيت امتحني شكرا':'Install امتحني شكرا');
  const text=installed
    ?(ar?'التطبيق موجود بالفعل على جهازك ويمكنك فتحه من قائمة التطبيقات.':'امتحني شكرا is already installed on this device and is ready to use.')
    :(unavailable
      ?(ar?'المتصفح لم يوفّر نافذة التثبيت الآن. جرّب فتح الموقع من Chrome وتأكد أن الموقع مؤهل للتثبيت.':'This browser has not made the install prompt available yet. Try opening B4 in Chrome and refresh the page.')
      :(ar?'ثبّت امتحني شكرا كتطبيق مستقل للوصول السريع وتجربة أفضل.':'Install امتحني شكرا as an app for faster access and a cleaner experience.'));
  const action=installed?(ar?'تم':'Done'):(unavailable?(ar?'حسنًا':'Got it'):(ar?'تثبيت الآن':'Install now'));
  modal(
    '<div class="install-modal">'+
      '<div class="install-modal-icon"><img src="/assets/icon.svg?v=2" alt="امتحني شكرا"></div>'+
      '<div class="install-modal-copy">'+
        '<div class="install-modal-kicker" dir="rtl">امتحني شكرا</div>'+
        '<h2>'+esc(title)+'</h2>'+
        '<p>'+esc(text)+'</p>'+
      '</div>'+
      (!installed&&!unavailable?'<div class="install-modal-points"><span>✓ '+(ar?'يعمل كتطبيق مستقل':'Runs like an app')+'</span><span>✓ '+(ar?'وصول أسرع':'Faster access')+'</span><span>✓ '+(ar?'واجهة أنظف':'Cleaner experience')+'</span></div>':'')+
      '<div class="install-modal-actions">'+
        '<button type="button" class="btn ghost install-modal-cancel">'+(installed||unavailable?(ar?'إغلاق':'Close'):(ar?'لاحقًا':'Later'))+'</button>'+
        '<button type="button" class="btn primary install-modal-confirm">'+esc(action)+'</button>'+
      '</div>'+
    '</div>'
  );
  $('#modal .install-modal-cancel')?.addEventListener('click',close);
  $('#modal .install-modal-confirm')?.addEventListener('click',async()=>{
    if(installed||unavailable)return close();
    close();
    await triggerB4Install();
  });
}
async function triggerB4Install(){
  if(!deferredInstallPrompt)return openInstallModal('unavailable');
  const prompt=deferredInstallPrompt;
  deferredInstallPrompt=null;
  try{
    await prompt.prompt();
    const result=await prompt.userChoice;
    if(result?.outcome==='accepted'){
      b4InstallState='installed';
      toast('Installing B4…');
    }else{
      b4InstallState='available';
      deferredInstallPrompt=prompt;
    }
  }catch(e){
    b4InstallState='available';
    deferredInstallPrompt=prompt;
    toast('Could not open the install prompt');
  }
}
async function installB4(){
  if(await detectB4Installed()){
    b4InstallState='installed';
    return openInstallModal('installed');
  }
  if(!deferredInstallPrompt){
    b4InstallState='unavailable';
    return openInstallModal('unavailable');
  }
  openInstallModal('ready');
}
let activeConfirmCancel=null;
const modalDrafts=new Map();
let activeModalDraftKey='';
function getModalDraftKey(html){
  const submit=(html.match(/onsubmit="([^"]+)"/)||[])[1]||'';
  const heading=(html.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/i)||[])[1]||'';
  const title=heading.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').trim();
  return submit||title?submit+'|'+title:'';
}
function captureModalDraft(){
  const root=$('#modal');
  if(!root||!activeModalDraftKey)return;
  if(activeModalDraftKey.includes('saveExam')&&typeof collectExamQuestions==='function'){
    collectExamQuestions();
    modalDrafts.set(activeModalDraftKey,{examDraft:JSON.parse(JSON.stringify(examDraft||[]))});
  }
  const fields=[...root.querySelectorAll('input,textarea,select')].filter(el=>el.type!=='password'&&el.type!=='file'&&(!activeModalDraftKey.includes('saveExam')||!el.closest('[data-qindex]')));
  const old=modalDrafts.get(activeModalDraftKey)||{};
  old.fields=fields.map(el=>({value:el.value,checked:!!el.checked}));
  old.savedAt=Date.now();
  modalDrafts.set(activeModalDraftKey,old);
}
function restoreModalDraft(key){
  if(!key)return;
  const saved=modalDrafts.get(key);
  if(!saved)return;
  if(saved.savedAt&&Date.now()-saved.savedAt>24*60*60*1000){modalDrafts.delete(key);return;}
  if(saved.examDraft&&key.includes('saveExam'))examDraft=JSON.parse(JSON.stringify(saved.examDraft));
  const fields=[...$('#modal').querySelectorAll('input,textarea,select')].filter(el=>el.type!=='password'&&el.type!=='file'&&(!key.includes('saveExam')||!el.closest('[data-qindex]')));
  (saved.fields||[]).forEach((item,i)=>{
    const el=fields[i];if(!el)return;
    if(el.type==='checkbox'||el.type==='radio')el.checked=item.checked;
    else el.value=item.value;
  });
}
const close=(fromPopstate=false)=>{
  if(activeConfirmCancel){
    const cancel=activeConfirmCancel;
    activeConfirmCancel=null;
    cancel();
    return
  }
  const form=$('#modal form');
  if(form?.dataset.b4SubmitSucceeded==='1')modalDrafts.delete(activeModalDraftKey);
  else captureModalDraft();
  $('#back')?.classList.remove('show');
  activeModalDraftKey='';
  if(!fromPopstate){window.b4SignupReturnToLogin=false;if(history.state?.b4Modal)history.back()}
};
window.b4Close=close;
document.addEventListener('click',e=>{
  const back=$('#back');
  if(!back?.classList.contains('show')||e.target!==back)return;
  // The code panel is a step in a flow, not a card you flick away: a tap in the
  // space around it must not throw the code out. The X and the back button still
  // close it. The panel gives a small nudge instead, so the tap is not silent.
  const panel=document.querySelector('#modal .otp-panel');
  if(panel){panel.classList.remove('otp-nudge');void panel.offsetWidth;panel.classList.add('otp-nudge');return}
  close();
});
document.addEventListener('input',e=>{
  if(!$('#back')?.classList.contains('show')||!$('#modal')?.contains(e.target))return;
  const form=e.target.closest('form');if(form)delete form.dataset.b4Submitted;
  captureModalDraft();
});
document.addEventListener('change',e=>{
  if(!$('#back')?.classList.contains('show')||!$('#modal')?.contains(e.target))return;
  const form=e.target.closest('form');if(form)delete form.dataset.b4Submitted;
  captureModalDraft();
});
document.addEventListener('submit',e=>{
  if(!$('#modal')?.contains(e.target))return;
  e.target.dataset.b4Submitted='1';
});
// While a modal is open it owns the page: everything behind it is inert, so no
// click, tap, scroll or Tab reaches the app, and Tab stays inside the dialog
// until it closes.
let modalReturnFocus=null;
const MODAL_FOCUSABLE='a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function modalFocusables(){
  const box=$('#modal');
  if(!box)return [];
  return [...box.querySelectorAll(MODAL_FOCUSABLE)]
    .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
}
function modalLock(on){
  const open=Boolean(on);
  if(open===document.body.classList.contains('b4-modal-open'))return;
  document.body.classList.toggle('b4-modal-open',open);
  for(const el of document.body.children){
    if(el.id==='back'||el.tagName==='SCRIPT'||el.tagName==='STYLE')continue;
    if(open)el.setAttribute('inert','');
    else el.removeAttribute('inert');
  }
  const box=$('#modal');
  if(box){box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('tabindex','-1')}
  if(open){
    modalReturnFocus=document.activeElement;
    setTimeout(()=>{const f=modalFocusables()[0];if(f)f.focus();else box?.focus()},60);
  }else{
    if(modalReturnFocus&&document.contains(modalReturnFocus)){try{modalReturnFocus.focus()}catch(e){}}
    modalReturnFocus=null;
  }
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  if(!$('#back')?.classList.contains('show'))return;
  const list=modalFocusables();
  const box=$('#modal');
  if(!list.length){e.preventDefault();box?.focus();return}
  const first=list[0],last=list[list.length-1];
  const active=document.activeElement;
  if(!box?.contains(active)){e.preventDefault();first.focus();return}
  if(e.shiftKey&&active===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&active===last){e.preventDefault();first.focus()}
},true);
const modalBackWatch=()=>{
  const back=$('#back');
  if(!back)return;
  new MutationObserver(()=>modalLock(back.classList.contains('show')))
    .observe(back,{attributes:true,attributeFilter:['class']});
};
modalBackWatch();
const modal=h=>{
  if($('#back')?.classList.contains('show'))captureModalDraft();
  else history.pushState({...history.state,b4View:S.view,b4Modal:true},'',location.href);
  $('#modal').innerHTML='<div class="modal">'+h+'</div>';
  activeModalDraftKey=getModalDraftKey(h);
  restoreModalDraft(activeModalDraftKey);
  enhancePasswordFields($('#modal'));
  $('#back').classList.add('show')
};
/* Password fields carry one eye on their inline end: press it and the dots become
   letters, press it again and they go back. The eye closes with a short animation
   so the change is visible, and it sits on the inline end so Arabic puts it on the
   left. The field keeps its id and its name, so every existing handler and the
   browser's own password manager still see the same input. */
function pwEyeMarkup(){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    + '<path class="pw-eye-shape" d="M2.4 12S6 5.7 12 5.7 21.6 12 21.6 12 18 18.3 12 18.3 2.4 12 2.4 12Z"/>'
    + '<circle class="pw-eye-pupil" cx="12" cy="12" r="3.1"/>'
    + '<path class="pw-eye-slash" d="M4.2 4.2 19.8 19.8"/>'
    + '</svg>';
}
function pwEyeLabel(shown){
  const ar=S.lang==='ar';
  return shown?(ar?'إخفاء كلمة السر':'Hide password'):(ar?'إظهار كلمة السر':'Show password');
}
function togglePasswordField(btn,input){
  const show=input.type==='password';
  input.type=show?'text':'password';
  btn.classList.toggle('shown',show);
  btn.setAttribute('aria-pressed',show?'true':'false');
  btn.setAttribute('aria-label',pwEyeLabel(show));
  btn.title=pwEyeLabel(show);
  // Keep the caret where it was: the person is usually mid-word.
  try{const end=input.value.length;input.focus({preventScroll:true});input.setSelectionRange(end,end)}catch(e){}
}
function enhancePasswordFields(root){
  const scope=root||document;
  if(!scope.querySelectorAll)return;
  scope.querySelectorAll('input[type="password"],input[data-pw-eye]').forEach(input=>{
    if(input.closest('.pw-wrap'))return;
    const parent=input.parentNode;
    if(!parent)return;
    const wrap=document.createElement('div');
    wrap.className='pw-wrap';
    parent.insertBefore(wrap,input);
    wrap.appendChild(input);
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='pw-eye';
    btn.innerHTML=pwEyeMarkup();
    btn.setAttribute('aria-label',pwEyeLabel(false));
    btn.setAttribute('aria-pressed','false');
    btn.title=pwEyeLabel(false);
    // mousedown is cancelled so pressing the eye never blurs the field or
    // reaches the label around it, which would otherwise focus the input again.
    btn.addEventListener('mousedown',e=>e.preventDefault());
    btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();togglePasswordField(btn,input)});
    wrap.appendChild(btn);
  });
}

function confirmAction(message,options={}){
  const title=options.title||'Confirm action';
  const confirmText=options.confirmText||'Confirm';
  const cancelText=options.cancelText||'Cancel';
  const danger=options.danger!==false;
  return new Promise(resolve=>{
    let settled=false;
    const finish=value=>{
      if(settled)return;
      settled=true;
      activeConfirmCancel=null;
      $('#back')?.classList.remove('show');
      // Do not let closing a confirmation modal navigate to an older view.
      // This was sending users from Chat back to Dashboard after deletion.
      if(history.state?.b4Modal)history.replaceState({...history.state,b4Modal:false,b4View:S.view},'',location.href);
      resolve(value)
    };
    activeConfirmCancel=()=>finish(false);
    modal(
      '<div class="confirm-modal">'+
        '<div class="confirm-icon '+(danger?'danger':'')+'">'+(danger?'!':'✓')+'</div>'+
        '<div class="confirm-content">'+
          '<div class="confirm-kicker" dir="rtl">امتحني شكرا</div>'+
          '<h2>'+esc(title)+'</h2>'+
          '<p>'+esc(message)+'</p>'+
        '</div>'+
        '<div class="confirm-actions">'+
          '<button type="button" class="btn ghost confirm-cancel">'+esc(cancelText)+'</button>'+
          '<button type="button" class="btn '+(danger?'danger':'primary')+' confirm-ok">'+esc(confirmText)+'</button>'+
        '</div>'+
      '</div>'
    );
    $('#modal .confirm-cancel')?.addEventListener('click',()=>finish(false));
    $('#modal .confirm-ok')?.addEventListener('click',()=>finish(true));
  })
}
const can=p=>{if(!S.me)return false;if(Number(S.me.is_super_admin)===1)return true;return (S.me.permissions||[]).includes(p)};
const nav=[];
const B4_ROUTE_PATHS={home:'/',join:'/join',reset:'/reset-password',exams:'/exam','exam-builder':'/exam/builder',results:'/results',reportBug:'/report-bug',suggestions:'/suggestions',developers:'/developers',admin:'/admin',settings:'/settings','admin:accounts':'/admin/accounts','admin:exams':'/admin/exams','admin:submissions':'/admin/submissions','admin:activity':'/admin/activity','admin:reports':'/admin/reports','admin:suggestions':'/admin/suggestions','admin:developers':'/admin/developers','admin:whatsapp':'/admin/whatsapp','admin:visitors':'/admin/visitors','admin:devvisits':'/admin/developer-visits','admin:wamsgs':'/admin/whatsapp-messages','teacher:exam-logs':'/exam-logs'};
function b4PathForView(view){
  if(view==='join'&&S.joinCode)return '/e/'+String(S.joinCode).toUpperCase();
  if(['exam-fullscreen','exam-run','exam-locked','exam-unavailable','exam-result','exam-answers','exam-review','exam-preview'].includes(view)){
    const examId=Number(S.pendingExamId||S.examRun?.id||S.examResult?.exam_id||S.examReview?.exam_id||S.examAnswers?.exam_id||S.examPreview?.examId||0);
    return examId?'/exam/'+examId:'/exam';
  }
  return B4_ROUTE_PATHS[view]||B4_ROUTE_PATHS.home;
}
function b4ReadRoute(pathname){
  let path=String(pathname||'/').split('?')[0].split('#')[0]||'/';
  while(path.length>1&&path.endsWith('/'))path=path.slice(0,-1);
  if(path==='/')return {view:'home',id:0};
  const direct=Object.entries(B4_ROUTE_PATHS).find(([,url])=>url===path);
  if(direct)return {view:direct[0],id:0};
  let m=path.match(/^\/e\/([A-Za-z0-9]+)$/);if(m)return {view:'join',code:m[1].toUpperCase(),id:0};
  m=path.match(/^\/exam\/(\d+)$/);if(m)return {view:'exams',id:Number(m[1]),examId:Number(m[1])};
  return {view:null,id:0};
}

function go(v){
  if(v==='settings'&&S.me)setTimeout(()=>loadAccount(true),0);
  const guestOk=['home','join','login','signup','reset','developers','settings','reportBug','suggestions'].includes(v);
  if(!S.me&&!guestOk){window.b4NextAfterLogin=b4PathForView(v);loginModal();return}
  if(S.view==='exam-run'&&v!=='exam-run'&&isExamCameraCaptureActive())return;
  if(S.view==='exam-run'&&v!=='exam-run'&&!window.examExitAllowed)lockActiveExam('LEFT_EXAM');
  const changeView=()=>{S.view=v;window.b4SaveView?.(v);render()};
  if(S.view!==v&&document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.startViewTransition(changeView);
  }else changeView();
  window.scrollTo({top:0,behavior:'smooth'});
  $('#side')?.classList.remove('open');
}
function isAdminAccount(user=S.me){
  return !!user && (Number(user.is_super_admin)===1 || String(user.role||'')==='ADMIN' || can('VIEW_ADMIN_CENTER'));
}
function buildNav(){
  const ar=S.lang==='ar';
  let a='<button data-v="home" class="'+(S.view==='home'?'active':'')+'">⌂ <span>'+(ar?'الرئيسية':'Home')+'</span></button>';
  // A visitor who is not signed in still gets the two ways to talk to us, and
  // nothing that needs an account.
  if(!S.me){
    a+='<button data-v="reportBug" class="'+(S.view==='reportBug'?'active':'')+'">⚑ <span>'+(ar?'الإبلاغ عن مشكلة':'Report bug')+'</span></button>';
    a+='<button data-v="suggestions" class="'+(S.view==='suggestions'?'active':'')+'">＋ <span>'+(ar?'اقتراحات':'Suggestions')+'</span></button>';
    a+='<button data-v="developers" class="'+(S.view==='developers'?'active':'')+'">⌘ <span>'+(ar?'المطورون':'Developers')+'</span></button>';
    return a;
  }
  const isTaker=String(S.me.role||'')==='TAKER';
  if(!isTaker)a+='<button data-v="exams" class="'+(S.view==='exams'?'active':'')+'">⌁ <span>'+(ar?'امتحاناتي':'My exams')+'</span></button>';
  a+='<button data-v="results" class="'+(S.view==='results'?'active':'')+'">◎ <span>'+(ar?'نتائجي':'My results')+'</span></button>';
  if(isAdminAccount())a+='<button data-v="admin" class="'+(s_viewAdmin()?'active':'')+'">✧ <span>'+(ar?'مركز الإدارة':'Admin center')+'</span></button>';
  a+='<button data-v="reportBug" class="'+(S.view==='reportBug'?'active':'')+'">⚑ <span>'+(ar?'الإبلاغ عن مشكلة':'Report bug')+'</span></button>';
  a+='<button data-v="suggestions" class="'+(S.view==='suggestions'?'active':'')+'">＋ <span>'+(ar?'اقتراحات':'Suggestions')+'</span></button>';
  a+='<button data-v="developers" class="'+(S.view==='developers'?'active':'')+'">⌘ <span>'+(ar?'المطورون':'Developers')+'</span></button>';
  return a;
}
const DOCK_ITEMS={home:{en:'Home',ar:'الرئيسية'},exams:{en:'Exams',ar:'امتحاناتي'},settings:{en:'Settings',ar:'الإعدادات'},more:{en:'More',ar:'المزيد'}};
function updateMobileDock(){
  const ar=S.lang==='ar';
  const examViews=['exams','exam-run','exam-result','exam-answers','exam-review','exam-preview','exam-fullscreen','exam-locked','exam-unavailable'];
  document.querySelectorAll('.mobile-dock [data-view]').forEach(btn=>{
    const view=btn.dataset.view,item=DOCK_ITEMS[view];
    const label=btn.querySelector('.dock-cap');
    if(label&&item)label.textContent=ar?item.ar:item.en;
    const active=view==='home'?S.view==='home':(view==='exams'?examViews.includes(S.view):(view==='settings'?S.view==='settings':false));
    btn.classList.toggle('is-active',active);
    if(active)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
    // One glider element marks the active item and slides between the tiles.
    if(typeof window.dockSync==='function')window.dockSync(S.view);
  });
}
function s_viewAdmin(){return String(S.view||'').startsWith('admin:')||S.view==='admin'}

function title(h,p,b=''){
  const ar=/[\u0600-\u06FF]/.test(String(h));
  const head=ar?'<span dir="rtl" lang="ar">'+h+'</span>':h;
  // An Arabic title keeps its own side of the page even when the site runs in
  // English, so the name reads from the right edge instead of the left.
  return '<div class="title'+(ar?' title-ar':'')+'"><div><h1'+(ar?' class="ruqaa"':'')+'>'+head+'</h1>'+(p?'<p>'+p+'</p>':'')+'</div><div class="actions">'+b+'</div></div>';
}

function isSuperAdminAccount(user=S.me){
  const flag=user?.is_super_admin;
  return Number(flag)===1||flag===true||String(flag??'').trim().toLowerCase()==='true';
}
function applySuperAdminCrown(){
  const me=S.me;
  const ownName=String(me?.display_name||'').trim();
  const publicName=String(window.B4_PUBLIC_SUPER_ADMIN?.display_name||'').trim();
  const isOwnSuper=isSuperAdminAccount(me);
  const isSuperName=name=>!!name&&((!!publicName&&name===publicName)||(isOwnSuper&&name===ownName));
  const topName=$('#topName');
  if(topName){
    const label=(ownName||t('guest'));
    if(topName.textContent!==label)topName.textContent=label;
    const topIsSuper=isSuperName(label);
    topName.classList.toggle('super-admin-crown-name',topIsSuper);
    if(topIsSuper)topName.setAttribute('title',label+' • Super Admin');
    else if(String(topName.getAttribute('title')||'').includes('Super Admin'))topName.removeAttribute('title');
  }
  document.querySelectorAll('b,strong,span,small,p,a,button,div').forEach(el=>{
    if(el===topName||el.children.length||!el.childNodes.length)return;
    const label=el.textContent.trim(),matches=isSuperName(label);
    if(matches){el.classList.add('super-admin-crown-name');if(!String(el.getAttribute('title')||'').includes('Super Admin'))el.setAttribute('title',label+' • Super Admin');}
    else if(el.classList.contains('super-admin-crown-name'))el.classList.remove('super-admin-crown-name');
  });
}

function peopleCard(x,type){const code=type==='student'?(x.student_code||''):(x.teacher_code||'');return '<article id="person-'+type+'-'+Number(x.id)+'" class="card people-card"><div class="item person-item" style="padding:0;border:0"><img class="avatar" data-user-avatar="'+esc(x.user_id||'')+'" src="'+esc(x.avatar_url||BROKEN_IMAGE_FALLBACK)+'"><div class="grow"><div class="person-name-line"><b>'+esc(x.display_name||x.official_name||'')+'</b></div><small class="muted identity-line">'+(code?'<span class="identity-code">'+esc(code)+'</span>':'<span class="identity-code empty-code">—</span>')+'</small></div><span class="badge">'+type+'</span></div>'+(can(type==='student'?'MANAGE_STUDENTS':'MANAGE_TEACHERS')?'<div class="actions-row"><button class="btn ghost" onclick="'+(type==='student'?'studentEdit('+x.id+')':'teacherEdit('+x.id+')')+'">Edit</button><button class="btn danger" onclick="'+(type==='student'?'studentDelete('+x.id+')':'teacherDelete('+x.id+')')+'">Delete</button></div>':'')+'</article>'}


function subjectsV(){return title(t('subjects'),'Subjects.',can('MANAGE_SUBJECTS')?'<button class="btn primary" onclick="subjectEdit()">＋ '+t('add')+'</button>':'')+'<div class="grid c3">'+S.subjects.map(s=>'<article class="card"><div class="head"><h3>'+esc(s.name)+'</h3></div><p class="muted">'+esc(s.teacher_name||'')+'</p>'+(can('MANAGE_SUBJECTS')?'<div class="actions-row"><button class="btn ghost" onclick="subjectEdit('+s.id+')">Edit</button><button class="btn danger" onclick="subjectDelete('+s.id+')">Delete</button></div>':'')+'</article>').join('')||'<div class="card empty">No subjects.</div>'+'</div>'}










function examTime(e){
  const endValue=e?.end_ms;
  const startValue=e?.exam_start_ms;
  const end=(endValue===null||endValue===undefined||endValue==='')?NaN:Number(endValue);
  const start=(startValue===null||startValue===undefined||startValue==='')?NaN:Number(startValue);
  const now=siteNowMs();
  const fmt=ms=>{const total=Math.max(0,Math.floor(ms/1000)),d=Math.floor(total/86400),h=Math.floor(total%86400/3600),m=Math.floor(total%3600/60),s=total%60;return d>0?d+'d '+h+'h '+m+'m':h>0?h+'h '+m+'m '+String(s).padStart(2,'0')+'s':m>0?m+'m '+String(s).padStart(2,'0')+'s':s+'s'};
  if(Number.isFinite(end)){const left=end-now;if(left<=0)return {label:'Exam closed',tone:'red',pct:0};if(!Number.isFinite(start)||start>=end)return {label:'Time left '+fmt(left),tone:'green',pct:100};const total=end-start;const pct=Math.min(100,Math.max(0,(left/total)*100));const tone=left<=10*60000?'red':left<=30*60000?'yellow':'green';return {label:'Time left '+fmt(left),tone,pct}}
  return {label:'No Deadline',tone:'green',pct:100};
}
function updateExamCountdowns(){document.querySelectorAll('[data-exam-id]').forEach(el=>{const e=S.exams.find(x=>Number(x.id)===Number(el.dataset.examId));if(!e)return;const tm=examTime(e);el.textContent=tm.label;el.className='countdown '+tm.tone;const bar=document.querySelector('[data-exam-bar="'+e.id+'"]');if(bar){bar.className=tm.tone;bar.style.width=tm.pct+'%'}const open=el.closest('.card')?.querySelector('[data-exam-open]');if(open){const closed=tm.label==='Exam closed';open.disabled=closed;open.classList.toggle('disabled',closed);open.title=tm.label}}
)}



function siteNowMs(){const o=Number(S.serverClockOffsetMs);return Date.now()+(Number.isFinite(o)?o:0)}
function updateLiveClock(){
  updateExamCountdowns();
}
async function syncSiteClock(){
  try{
    const before=Date.now();
    const d=await api('/api/time');
    const after=Date.now();
    const server=Number(d.epoch_ms);
    if(!Number.isFinite(server))return;
    S.serverClockOffsetMs=server-((before+after)/2);
    S.serverNowMs=server;
    S.serverTimeZone=d.time_zone||'Africa/Cairo';
    updateLiveClock();
  }catch{}
}

function liveDataSignature(){
  return JSON.stringify({
    students:S.students.map(x=>[x.id,x.display_name,x.avatar_url]),
    teachers:S.teachers.map(x=>[x.id,x.display_name,x.avatar_url]),
    subjects:S.subjects.map(x=>[x.id,x.name,x.progress,x.teacher_name]),
    exams:S.exams.map(x=>[x.id,x.title,x.status,x.starts_at,x.ends_at,x.duration_minutes]),
    notifications:S.notifications.map(x=>[x.id,x.title,x.body,x.read_at])
  })
}

let examExitGuardInstalled=false;
window.examExitAllowed=false;
window.examViewportBaseline=null;
function captureExamViewport(){
  window.examViewportBaseline={
    width:Number(window.innerWidth||0),
    outerWidth:Number(window.outerWidth||window.innerWidth||0),
    height:Number(window.outerHeight||window.innerHeight||0),
    screenWidth:Number(window.screen?.width||0),
    screenHeight:Number(window.screen?.height||0),
    availWidth:Number(window.screen?.availWidth||0),
    availHeight:Number(window.screen?.availHeight||0)
  };
}
function isExamCameraCaptureActive(){
  if(window.examCameraCapturePending)return true;
  try{
    const until=Number(sessionStorage.getItem('b4ExamCameraCaptureUntil')||0);
    return until>Date.now();
  }catch{return false}
}
function beginExamCameraCapture(){
  window.examCameraCapturePending=true;
  try{sessionStorage.setItem('b4ExamCameraCaptureUntil',String(Date.now()+10*60*1000))}catch{}
  clearTimeout(window.examCameraCaptureReturnTimer);
}
function finishExamCameraCapture(hasFile){
  clearTimeout(window.examCameraCaptureReturnTimer);
  window.examCameraCapturePending=false;
  try{sessionStorage.removeItem('b4ExamCameraCaptureUntil')}catch{}
  if(S.view==='exam-run'&&!window.examExitAllowed){
    // Opening the native camera/file picker can leave browser fullscreen and
    // restore the page with different viewport dimensions. Re-baseline first.
    captureExamViewport();
    window.examCameraReturnGraceUntil=Date.now()+8000;
    const activeFullscreen=!!(document.fullscreenElement||document.webkitFullscreenElement);
    if(window.examFullscreenRequired&&!activeFullscreen){
      // Mobile browsers generally cannot re-enter fullscreen without a fresh user gesture.
      // Do not punish the student for the camera picker exiting fullscreen.
      window.examFullscreenRequired=false;
      window.examFullscreenSuspendedForCamera=true;
    }
  }
}
function lockActiveExam(reason='LEFT_EXAM'){
  const id=Number(S.examRun?.id||0);
  if(!id||window.examExitAllowed||S.view!=='exam-run'||isExamCameraCaptureActive())return;
  window.examExitAllowed=true;
  clearInterval(window.examTimer);
  clearTimeout(examSaveTimer);
  if(S.examRun){
    S.examRun.locked=true;
    S.examRun.lockReason=reason;
    const messages={
      SCREENSHOT_KEY_DETECTED:'A Print Screen key press was detected. Your exam was automatically locked.',
      APP_SWITCH_OR_CAPTURE:'The exam tab or browser became hidden. The website cannot identify whether this was an app switch, screen recording, or screen sharing.',
      FULLSCREEN_EXIT:'Full Screen was exited during the exam.',
      WINDOW_RESIZED:'A major window-size change was detected during the exam.',
      PAGE_CLOSED_OR_RELOADED:'The exam page was closed or reloaded.',
      LEFT_EXAM:'You left the exam screen during the exam.'
    };
    S.examRun.lockMessage=messages[reason]||'A security rule was triggered. Your exam was automatically locked.';
  }
  const local=S.exams.find(x=>Number(x.id)===id);
  if(local)local.attempt_status='LOCKED';
  window.examFullscreenRequired=false;
  try{
    const payload=JSON.stringify({reason,answers:collectExamAnswers()});
    const url=API+'/api/exams/'+id+'/lock';
    fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:payload,credentials:'include',keepalive:true})
      .then(response=>{if(!response.ok)throw new Error('Exam lock request failed');})
      .catch(()=>{
        try{navigator.sendBeacon?.(url,new Blob([payload],{type:'application/json'}));}catch{}
      });
  }catch{}
}
function showExamLockedIfNeeded(){
  if(S.view!=='exam-run'||!S.examRun?.locked)return;
  S.view='exam-locked';
  render();
  window.scrollTo({top:0,behavior:'smooth'});
}
function installExamExitGuard(){
  if(examExitGuardInstalled)return;
  examExitGuardInstalled=true;
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'&&S.view==='exam-run'&&!window.examExitAllowed&&!isExamCameraCaptureActive()){
      lockActiveExam('APP_SWITCH_OR_CAPTURE');
      return;
    }
    if(document.visibilityState==='visible')showExamLockedIfNeeded();
  });
  window.addEventListener('pagehide',()=>{
    if(S.view==='exam-run'&&!window.examExitAllowed&&!isExamCameraCaptureActive()){
      lockActiveExam('PAGE_CLOSED_OR_RELOADED');
    }
  });
  const checkExamFullscreen=()=>{
    if(S.view!=='exam-run'||!window.examFullscreenRequired||window.examExitAllowed||isExamCameraCaptureActive())return;
    const activeFullscreen=!!(document.fullscreenElement||document.webkitFullscreenElement);
    if(!activeFullscreen){
      // Native camera/file pickers may dispatch fullscreenchange AFTER the
      // input change/focus event. During this short return grace, treat that
      // delayed exit as part of the camera flow, not as an exam violation.
      const cameraGraceUntil=Number(window.examCameraReturnGraceUntil||0);
      if(cameraGraceUntil>Date.now()){
        window.examFullscreenRequired=false;
        window.examFullscreenSuspendedForCamera=true;
        return;
      }
      lockActiveExam('FULLSCREEN_EXIT');
      showExamLockedIfNeeded();
    }
  };
  document.addEventListener('fullscreenchange',checkExamFullscreen);
  document.addEventListener('webkitfullscreenchange',checkExamFullscreen);
  // Some mobile browsers miss or delay the fullscreenchange event. Keep a small watchdog
  // while an exam is active so leaving fullscreen is still caught.
  clearInterval(window.examFullscreenWatchdog);
  window.examFullscreenWatchdog=setInterval(checkExamFullscreen,500);
  // Detect split-screen and floating/pop-up windows by comparing both inner and outer dimensions.
  // Use outerHeight rather than innerHeight to avoid treating the on-screen keyboard as a resize.
  const checkWindowDimensions=()=>{
    if(S.view!=='exam-run'||window.examExitAllowed||isExamCameraCaptureActive())return;
    const base=window.examViewportBaseline;
    if(!base)return;
    const width=Number(window.innerWidth||0);
    const outerWidth=Number(window.outerWidth||width);
    const height=Number(window.outerHeight||window.innerHeight||0);
    const widthReduced=(base.width>0&&width>0&&width<=base.width*0.90)||
      (base.outerWidth>0&&outerWidth>0&&outerWidth<=base.outerWidth*0.90);
    const heightReduced=base.height>0&&height>0&&height<=base.height*0.82;
    const screenWidth=Number(window.screen?.width||base.screenWidth||0);
    const screenHeight=Number(window.screen?.height||base.screenHeight||0);
    const availWidth=Number(window.screen?.availWidth||base.availWidth||screenWidth);
    const availHeight=Number(window.screen?.availHeight||base.availHeight||screenHeight);
    const alreadyInNarrowWindow=(screenWidth>0&&width>0&&width<=screenWidth*0.86)||
      (availWidth>0&&outerWidth>0&&outerWidth<=availWidth*0.86);
    const alreadyInShortWindow=(screenHeight>0&&height>0&&height<=screenHeight*0.76)||
      (availHeight>0&&height>0&&height<=availHeight*0.76);
    if(!widthReduced&&!heightReduced&&!alreadyInNarrowWindow&&!alreadyInShortWindow)return;
    lockActiveExam('WINDOW_RESIZED');
    showExamLockedIfNeeded();
  };
  window.addEventListener('resize',checkWindowDimensions,{passive:true});
  window.visualViewport?.addEventListener('resize',checkWindowDimensions,{passive:true});
  window.addEventListener('orientationchange',()=>{setTimeout(checkWindowDimensions,300)});
  window.addEventListener('pageshow',checkWindowDimensions);
  const resumeAfterCameraClosed=()=>{
    if(!isExamCameraCaptureActive())return;
    clearTimeout(window.examCameraCaptureReturnTimer);
    // Some mobile browsers return from the native camera without firing input/change
    // (for example when the user cancels). Keep the exemption briefly after focus returns.
    window.examCameraCaptureReturnTimer=setTimeout(()=>{
      if(!isExamCameraCaptureActive())return;
      finishExamCameraCapture(false);
      // finishExamCameraCapture refreshes the viewport baseline. Do not immediately
      // run the old resize baseline against the camera/browser transition.
    },12000);
  };
  window.addEventListener('focus',resumeAfterCameraClosed);
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')resumeAfterCameraClosed();
  });
  checkWindowDimensions();
}
installExamExitGuard();
installExamContentProtection();

function patchExamCards(items){
  const root=document.querySelector('#content > .grid.exam-cards');
  if(!root)return;
  const nextItems=Array.isArray(items)?items:[];
  const existing=new Map([...root.children].filter(el=>el.dataset?.liveId).map(el=>[String(el.dataset.liveId),el]));
  if(!nextItems.length){
    root.innerHTML='<div class="card empty">No exams.</div>';
    return;
  }
  root.querySelectorAll(':scope > .empty, :scope > .card.empty').forEach(el=>el.remove());
  const ordered=[];
  for(const item of nextItems){
    const id=String(item.id);
    let node=existing.get(id);
    const holder=document.createElement('template');
    holder.innerHTML=String(examCard(item)).trim();
    const fresh=holder.content.firstElementChild;
    if(!fresh)continue;
    if(node){
      existing.delete(id);
      [...node.attributes].forEach(attr=>{if(!fresh.hasAttribute(attr.name))node.removeAttribute(attr.name)});
      [...fresh.attributes].forEach(attr=>{if(node.getAttribute(attr.name)!==attr.value)node.setAttribute(attr.name,attr.value)});
      morphHtml(node,fresh.innerHTML);
    }else{
      node=fresh;
    }
    ordered.push(node);
  }
  ordered.forEach((node,index)=>{
    const current=root.children[index];
    if(current!==node)root.insertBefore(node,current||null);
  });
  existing.forEach(node=>node.remove());
}
let liveSyncBusy=false;
let examCenterSyncBusy=false;
let examCenterSyncPending=false;
async function syncExamCenter(){
  if(!S.me||S.view!=='exams')return;
  if(examCenterSyncBusy){examCenterSyncPending=true;return;}
  examCenterSyncBusy=true;
  try{
    const data=await api('/api/exams/live',{cache:'no-store'});
    const next=Array.isArray(data.exams)?data.exams:[];
    if(JSON.stringify(next)===JSON.stringify(S.exams||[]))return;
    S.exams=next;
    patchExamCards(S.exams);
    updateExamCountdowns();
  }catch(e){
    console.warn('Live Exam Center sync failed:',e.message);
  }finally{
    examCenterSyncBusy=false;
    if(examCenterSyncPending){
      examCenterSyncPending=false;
      Promise.resolve().then(()=>syncExamCenter());
    }
  }
}
async function syncLiveData(forceFull=false){
  if(liveSyncBusy||!S.me)return;
  if(!forceFull&&S.view==='exams'){await syncExamCenter();return;}
  liveSyncBusy=true;
  try{
    const before=liveDataSignature();
    const beforeMe=JSON.stringify({
      id:S.me?.id,
      role:S.me?.role,
      is_super_admin:Number(S.me?.is_super_admin||0),
      status:S.me?.status,
      permissions:[...(S.me?.permissions||[])].slice().sort()
    });
    let meChanged=false;
    try{
      const meRes=await api('/api/auth/me',{cache:'no-store'});
      const nextMe=meRes.user;
      const afterMe=JSON.stringify({
        id:nextMe?.id,
        role:nextMe?.role,
        is_super_admin:Number(nextMe?.is_super_admin||0),
        status:nextMe?.status,
        permissions:[...(nextMe?.permissions||[])].slice().sort()
      });
      meChanged=beforeMe!==afterMe;
      S.me=nextMe;
    }catch(e){
      if(/Session expired|Not logged in|Login required/i.test(String(e?.message||''))){
        S.me=null;S.offlineMode=false;try{localStorage.removeItem('b4OfflineUser')}catch{}
        try{window.globalRealtimeStream?.close()}catch{}
        window.globalRealtimeStream=null;
        render();
        return;
      }
    }
    await loadData();
    const changed=before!==liveDataSignature();
    if(!changed&&!meChanged)return;

    // Permission / role / account-status changes must take effect immediately.
    // They are more important than preserving an open modal or form because
    // the current user's visible navigation and access may have changed.
    if(meChanged){
      render();
      return;
    }

    if($('#back')?.classList.contains('show'))return;
    if(S.view==='chat'||S.view==='teacherChat')return;
    if(S.view==='exam-run'||S.view==='exam-result'||S.view==='exam-answers'||S.view==='exam-review'||S.view==='exam-preview')return;
    if(!changed)return;
    if(S.view==='teacher:exam-logs'){teacherExamLogsLoad({silent:true});return}
    if(S.view.startsWith('admin:')){adminLoad(S.view.slice(6));return}
    if($('#back')?.classList.contains('show'))return;
    if(S.view==='chat'||S.view==='teacherChat')return;
    if(S.view==='exam-run'||S.view==='exam-result'||S.view==='exam-answers'||S.view==='exam-review'||S.view==='exam-preview')return;
    if(S.view==='exams'){
      patchLiveCards('#content > .grid.c2',S.exams,e=>{
        const tm=examTime(e);
        return '<article class="card" data-live-id="'+esc(e.id)+'"><div class="head"><span class="badge">'+esc(e.status)+'</span><span class="muted">'+esc(e.subject_name||'')+'</span></div><h3>'+esc(e.title)+'</h3><p class="muted">'+esc(e.description||'')+'</p><div class="meter"><span>Exam time</span><b class="countdown '+tm.tone+'" data-exam-id="'+e.id+'">'+tm.label+'</b></div><div class="assignment-bar exam-time-bar"><span class="'+tm.tone+'" data-exam-bar="'+e.id+'" style="width:'+tm.pct+'%"></span></div><div class="actions-row"><button class="btn primary" data-exam-open '+(tm.label==='Exam closed'?'disabled':'')+' onclick="startExam('+e.id+')">Open</button>'+(can('MANAGE_EXAMS')?'<button class="btn ghost" onclick="examEdit('+e.id+')">Edit</button><button class="btn danger" onclick="delAPI(\'/api/admin/exams/'+e.id+'\',\'Exam deleted\')">Delete</button><button class="btn ghost" onclick="submissions('+e.id+')">Submissions</button>':'')+'</div></article>';
      });
      updateExamCountdowns();
      return;
    }
    render();
  }catch{}
  finally{liveSyncBusy=false}
}
function ensureGlobalRealtime(){
  if(!S.me)return;
  if(window.globalRealtimeStream&&window.globalRealtimeStream.readyState!==2)return;
  try{
    window.globalRealtimeStream=new EventSource(API+'/api/live/stream',{withCredentials:true});
    window.globalRealtimeStream.addEventListener('open',()=>{
      window.globalRealtimeOnline=true;
      clearInterval(window.liveFallbackTimer);
    });
    let liveEventQueue=[];
    let liveEventFlushQueued=false;
    window.globalRealtimeStream.addEventListener('data-changed',(event)=>{
      try{liveEventQueue.push(JSON.parse(event.data||'{}'))}catch{liveEventQueue.push({})}
      if(liveEventFlushQueued)return;
      liveEventFlushQueued=true;
      queueMicrotask(async()=>{
        liveEventFlushQueued=false;
        const events=liveEventQueue.splice(0);
        await syncLiveData();
        const paths=events.map(x=>String(x.path||''));
        if(S.view==='teacher:exam-logs')teacherExamLogsLoad({silent:true});
        if(S.view==='exam-review'&&paths.some(p=>/\/api\/(admin\/exams|exams)\/.*(submission|grade|unlock|lock)/i.test(p)))refreshExamReviewLive();
        if(S.view==='exam-answers'&&paths.some(p=>/\/api\/(admin\/exams|exams)\/.*(grade|submission)/i.test(p)))refreshExamAnswersLive();
      });
    });
    window.globalRealtimeStream.addEventListener('permissions-changed',()=>syncLiveData(true));
    window.globalRealtimeStream.addEventListener('exam-locked',(event)=>{
      try{
        const data=JSON.parse(event.data||'{}');
        const examId=Number(data.examId||0);
        if(!examId)return;
        if(Number(S.examRun?.id)===examId&&S.view==='exam-run'){
          clearInterval(window.examTimer);clearTimeout(examSaveTimer);
          S.examRun={...S.examRun,locked:true,lockMessage:'This exam was locked on the device where it was started.'};
          S.view='exam-locked';window.examExitAllowed=true;
          if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
          render();window.scrollTo({top:0,behavior:'smooth'});
        }else if(Number(S.pendingExamId)===examId&&S.view==='exam-fullscreen'){
          S.pendingExamId=null;S.examRun={id:examId,locked:true,lockMessage:'This exam was locked on another device.'};
          S.view='exam-locked';render();
        }
        if(S.view==='exams')syncExamCenter();
      }catch{}
    });
    window.globalRealtimeStream.addEventListener('exam-submitted',(event)=>{
      try{
        const data=JSON.parse(event.data||'{}');
        const examId=Number(data.examId||0);
        if(examId&&Number(S.examRun?.id)===examId&&S.view==='exam-run'){
          clearInterval(window.examTimer);clearTimeout(examSaveTimer);
          window.examExitAllowed=true;S.examRun=null;
          loadStudentExamAnswers(examId);
        }
      }catch{}
    });
    window.globalRealtimeStream.addEventListener('exam-auto-submitted',(event)=>{
      try{
        const data=JSON.parse(event.data||'{}');
        const examId=Number(data.examId||0);
        if(examId&&Number(S.examRun?.id)===examId&&S.view==='exam-run'){
          clearInterval(window.examTimer);clearTimeout(examSaveTimer);
          window.examExitAllowed=true;S.examRun=null;
          loadStudentExamAnswers(examId);
        }
      }catch{}
    });
    window.globalRealtimeStream.addEventListener('exam-unlocked',async(event)=>{
      try{
        const data=JSON.parse(event.data||'{}');
        const examId=Number(data.examId||0);
        if(examId&&S.view==='exam-locked'&&Number(S.examRun?.id)===examId){
          toast('Exam unlocked — press Full Screen to continue.');
          await startExam(examId);
          return;
        }
        if(S.view==='join'&&Number(S.joinExam?.id)===examId){
          // Sitting on the exam's own page: reload it so the card turns into
          // "Continue exam" with the clock that was frozen for them.
          await joinLookup(S.joinExam?.code||S.joinCode||'');
          toast('Your exam has been unlocked');
          return;
        }
        if(S.view==='exams')await syncExamCenter();
        else await syncLiveData();
        if(examId)toast('Your exam has been unlocked');
      }catch{}
    });
    window.globalRealtimeStream.addEventListener('notification',(event)=>{
      try{
        const n=JSON.parse(event.data||'{}');
        if(!n?.id)return;
        if((S.notifications||[]).some(x=>Number(x.id)===Number(n.id)))return;
        S.notifications=[n,...(S.notifications||[])].slice(0,30);
        updateNotificationBadge();
        const title=String(n.title||'New notification');
        const body=String(n.body||'');
        toast(body?title+' — '+body:title);
        if($('#back')?.classList.contains('show')&&document.querySelector('.notification-modal'))openNotifications();
      }catch{}
    });
    window.globalRealtimeStream.addEventListener('ready',()=>{window.globalRealtimeOnline=true});
    window.globalRealtimeStream.onerror=()=>{
      window.globalRealtimeOnline=false;
      clearInterval(window.liveFallbackTimer);
      window.liveFallbackTimer=setInterval(()=>{if(!window.globalRealtimeOnline)syncLiveData()},3000);
    };
  }catch{
    window.globalRealtimeOnline=false;
    clearInterval(window.liveFallbackTimer);
    window.liveFallbackTimer=setInterval(syncLiveData,15000);
  }
}






function liveDataLoop(){
  clearInterval(window.liveDataTimer);
  clearInterval(window.liveFallbackTimer);
  ensureGlobalRealtime();
}











/* ===== Preview: the examiner looks at the exam, answers marked ===== */
// Preview used to open the public /e/CODE page, which asks for a name and then
// starts a real attempt. It now reads the exam as its owner, shows every question
// with the right option marked and the wrong ones marked as wrong, and writes
// nothing: no attempt, no answer, no score. It works whatever the exam's status
// is, so an exam can be checked before it opens or after it closes.
async function previewExam(id){
  const examId=Number(id);
  if(!Number.isSafeInteger(examId)||examId<1)return toast('Invalid exam');
  S.examPreview={examId,loading:true,error:''};
  S.view='exam-preview';
  render();
  window.scrollTo({top:0,behavior:'smooth'});
  try{
    const [d,m]=await Promise.all([
      api('/api/exams/'+examId+'/edit',{cache:'no-store'}),
      api('/api/exams/'+examId+'/mode',{cache:'no-store'}).catch(()=>null)
    ]);
    if(S.view!=='exam-preview'||Number(S.examPreview?.examId)!==examId)return;
    S.examPreview={examId,loading:false,error:'',exam:d.exam||{},questions:d.questions||[],mode:String(m?.mode||'NORMAL').toUpperCase(),seconds:Array.isArray(m?.seconds)?m.seconds:[]};
  }catch(e){
    if(S.view!=='exam-preview'||Number(S.examPreview?.examId)!==examId)return;
    S.examPreview={examId,loading:false,error:e.message||'Could not load this exam'};
  }
  render();
}
// One option, marked. No input and no click handler: a preview cannot be answered.
function examPreviewChoiceHTML(letter,text,isCorrect,ar){
  return '<div class="exam-preview-choice '+(isCorrect?'is-correct':'is-wrong')+'"><span class="choice-letter">'+esc(letter)+'</span><span class="exam-preview-option" dir="auto">'+esc(text)+'</span><span class="exam-preview-mark">'+(isCorrect?(ar?'صح':'Correct'):(ar?'غلط':'Wrong'))+'</span></div>';
}
function examPreviewQuestionHTML(q,i,ar,seconds){
  const type=String(q.question_type||'MCQ').toUpperCase();
  const opts=Array.isArray(q.options_json)?q.options_json:[];
  const correct=String(q.correct_answer??'').trim();
  const limit=Number(seconds||0);
  let body='';
  if(type==='TRUE_FALSE'){
    body='<div class="exam-preview-choices">'+examPreviewChoiceHTML('✓','True',correct==='TRUE',ar)+examPreviewChoiceHTML('✕','False',correct==='FALSE',ar)+'</div>';
  }else if(type==='MCQ'){
    body='<div class="exam-preview-choices">'+(opts.length?opts.map((o,j)=>examPreviewChoiceHTML(String.fromCharCode(65+j),o,String(o)===correct,ar)).join(''):'<p class="muted">'+(ar?'السؤال ده لسه مفيش فيه اختيارات.':'This question has no options yet.')+'</p>')+'</div>';
  }else{
    body='<div class="exam-preview-open"><span class="exam-preview-open-label">'+(type==='LONG'?(ar?'إجابة طويلة':'Long answer'):(ar?'إجابة قصيرة':'Short answer'))+'</span><p class="muted">'+(type==='LONG'
      ?(ar?'الطالب بيكتب الإجابة هنا أو يبعت صورة من إجابته بخط إيده، وانت اللي بتصححها.':'The student writes the answer here, or sends a photo of a handwritten answer. You mark this one yourself.')
      :(ar?'الطالب بيكتب الإجابة هنا، وانت اللي بتصححها.':'The student writes the answer here, and you mark it yourself.'))+'</p></div>';
  }
  return '<article class="exam-run-question exam-preview-question"><div class="exam-question-top"><span class="question-number">'+(ar?'سؤال ':'Question ')+(i+1)+'</span><span class="exam-preview-tags"><span class="badge">'+esc(type==='TRUE_FALSE'?'TRUE / FALSE':type)+'</span><span class="badge">'+Number(q.points||0)+' '+(ar?'درجة':'pt')+'</span>'+(limit?'<span class="badge">'+(limit<60?(limit+' '+(ar?'ثانية':'sec')):(Math.round(limit/6)/10+' '+(ar?'دقيقة':'min')))+'</span>':'')+'</span></div><h3 dir="auto">'+esc(q.question_text||'')+'</h3>'+body+'</article>';
}
function examPreviewV(){
  const ar=S.lang==='ar';
  const p=S.examPreview||{};
  const back='<button class="btn ghost" onclick="go(\'exams\')">'+(ar?'رجوع لامتحاناتي':'Back to Exams')+'</button>';
  const head=()=>title(ar?'معاينة الامتحان':'Exam preview','',back);
  if(!p.examId)return head()+'<div class="card empty">'+(ar?'افتح المعاينة من صفحة امتحاناتي.':'Open a preview from My exams.')+'</div>';
  if(p.loading)return head()+'<div class="card empty">'+(ar?'بجيب الامتحان…':'Loading the exam…')+'</div>';
  if(p.error)return head()+'<div class="card notice">'+esc(p.error)+'</div>';
  const exam=p.exam||{},questions=p.questions||[],perQuestion=p.mode==='PER_QUESTION';
  const totalPoints=questions.reduce((n,x)=>n+Number(x.points||0),0);
  const chips=['<span class="exam-preview-chip">'+questions.length+' '+(ar?'سؤال':'questions')+'</span>','<span class="exam-preview-chip">'+Number(totalPoints)+' '+(ar?'درجة':'points')+'</span>'];
  if(perQuestion)chips.push('<span class="exam-preview-chip">'+(ar?'وقت لكل سؤال':'Per-question timer')+'</span>');
  else if(Number(exam.duration_minutes||0))chips.push('<span class="exam-preview-chip">'+Number(exam.duration_minutes)+' '+(ar?'دقيقة':'minutes')+'</span>');
  if(exam.status)chips.push('<span class="exam-preview-chip is-status">'+esc(String(exam.status))+'</span>');
  const hero='<div class="exam-preview-hero"><span class="eyebrow">'+(ar?'معاينة · زي ما الطالب شايفها':'PREVIEW · AS YOUR STUDENTS SEE IT')+'</span><h2 dir="auto">'+esc(exam.title||'Exam')+'</h2>'+(exam.description?'<p dir="auto">'+esc(exam.description)+'</p>':'')+'<div class="exam-preview-chips">'+chips.join('')+'</div></div>';
  const banner='<div class="exam-preview-banner">'+icon('exam')+'<div><b>'+(ar?'دي معاينة بس':'Preview only')+'</b><p>'+(ar?'الإجابة الصح متعلمة صح، والغلط متعلم غلط. مفيش محاولة بتتعمل ومفيش درجة بتتحسب، تقدر تقفلها في أي وقت.':'The right answer is marked correct and the others are marked wrong. Nothing is submitted, no attempt is recorded and no grade is counted, so you can close this whenever you like.')+'</p></div></div>';
  const list=questions.length
    ?'<div class="exam-preview-list">'+questions.map((q,i)=>examPreviewQuestionHTML(q,i,ar,perQuestion?(p.seconds||[])[i]:0)).join('')+'</div>'
    :'<div class="card empty"><h3>'+(ar?'الامتحان ده لسه مفيش فيه أسئلة':'This exam has no questions yet')+'</h3><p class="muted">'+(ar?'ضيف أسئلة من Edit وهتلاقيها هنا في المعاينة.':'Add questions from Edit and they will show up here.')+'</p></div>';
  const actions='<div class="exam-preview-actions">'+back+'<button class="btn ghost" onclick="examEdit('+Number(p.examId)+')">'+(ar?'تعديل الامتحان':'Edit exam')+'</button><button class="btn ghost" onclick="go(\'exams\')">'+(ar?'خلصت المعاينة':'Done')+'</button></div>';
  return head()+hero+banner+list+actions;
}
function examCard(e){
  const tm=examTime(e);
  const share=location.origin+'/e/'+encodeURIComponent(e.code||'');
  return '<article class="card exam-card" data-live-id="'+esc(e.id)+'"><div class="head"><span class="badge">'+esc(e.status)+'</span><span class="muted">'+esc(e.code||'')+'</span></div><h3>'+esc(e.title)+'</h3><p class="muted">'+esc(e.description||'')+'</p>'+
  '<div class="meter"><span>Exam time</span><b class="countdown '+tm.tone+'" data-exam-id="'+e.id+'">'+tm.label+'</b></div>'+
  '<p class="muted exam-meta" dir="ltr">'+Number(e.question_count||0)+' questions · '+Number(e.attempt_count||0)+' started · '+Number(e.submitted_count||0)+' submitted</p>'+
  '<div class="actions-row"><button class="btn primary" onclick="openExamSubmissions('+e.id+')">Submissions</button>'+
  '<button class="btn ghost" onclick="examEdit('+e.id+')">Edit</button>'+
  '<button class="btn ghost" onclick="copyExamCode(\''+esc(e.code||'')+'\')">Copy link</button>'+
  '<button class="btn ghost" onclick="examQrModal(\''+esc(e.code||'')+'\')">QR</button>'+
  '<button class="btn ghost" onclick="previewExam('+Number(e.id||0)+')">Preview</button></div></article>';
}
function examsV(){
  if(String(S.me?.role||'')==='TAKER')return resultsV();
  return title('My exams','','<button class="btn primary" onclick="examEdit()">＋ New exam</button><button class="btn ghost" onclick="examImportExamOpen()">⤒ Import exam</button>')+
  '<div class="grid c2 exam-cards">'+((S.exams||[]).length?(S.exams||[]).map(examCard).join(''):'<div class="card empty">No exams yet. Create your first one.</div>')+'</div>';
}










function examSecurityTime(value){
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return String(value||'');
  const locale=S.lang==='ar'?'ar-EG':'en-GB';
  return d.toLocaleString(locale,{
    timeZone:'Africa/Cairo',
    day:'2-digit',
    month:'2-digit',
    hour:'2-digit',
    minute:'2-digit',
    hour12:false
  }).replace(',',' •');
}























if(!window.__b4OutboxOnlineBound){
  window.__b4OutboxOnlineBound=true;
  }

const ADMIN_TABS=[['admin','Overview','نظرة عامة'],['admin:accounts','Accounts','الحسابات'],['admin:exams','Exams','الامتحانات'],['admin:submissions','Submissions','التسليمات'],['admin:reports','Reports','البلاغات'],['admin:suggestions','Suggestions','الاقتراحات'],['admin:developers','Developers','المطورون'],['admin:activity','Logs','السجلات'],['admin:visitors','Visitors','الزوار'],['admin:devvisits','Dev visits','زيارات المطورين'],['admin:whatsapp','WhatsApp','WhatsApp'],['admin:wamsgs','Send message','ابعت رسالة']];
function adminTabs(active){
  const tabs=ADMIN_TABS.filter(([v])=>v!=='admin:visitors'||isSuperAdminAccount());
  return '<div class="admin-tabs">'+tabs.map(([v,l,a])=>'<button class="admin-tab'+(v===active?' active':'')+'" onclick="go(\''+v+'\')">'+(S.lang==='ar'?(a||l):l)+'</button>').join('')+'</div>';
}
function adminV(){
  if(!isAdminAccount())return title('Admin center','This page is for admins only.')+adminEmpty('Ask the owner of the site to make your account an admin.');
  return title('Admin center','Every account, exam and submission on the site.')+adminTabs('admin')+'<div id="adminRoot"><div class="card empty">Loading…</div></div>';
}
function teacherCenterV(){const ar=S.lang==='ar';return title(t('teacherCenter'),ar?'أدوات المدرس':'Teacher tools')+'<div class="grid c3">'+[['exams',ar?'إنشاء الامتحانات':'Create exams','MANAGE_EXAMS'],['exam-logs',ar?'سجلات الامتحانات':'Exam Logs','MANAGE_EXAMS']].filter(x=>can(x[2])).map(x=>'<button class="card admin-card" onclick="'+(x[0]==='exam-logs'?'go(\'teacher:exam-logs\')':'go(\''+x[0]+'\')')+'"><span>'+(x[0]==='exam-logs'?'◷':'✦')+'</span><h3>'+x[1]+'</h3></button>').join('')+'</div>'}
function settingsV(){
  const ar=S.lang==='ar';
  const seg=(options,current,handler)=>'<div class="seg">'+options.map(([value,label])=>
    '<button type="button" class="seg-btn'+(String(current)===String(value)?' active':'')+'" onclick="'+handler+'(\''+value+'\')">'+label+'</button>').join('')+'</div>';
  const row=(title,sub,control)=>'<div class="setting-row"><div class="setting-text"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+control+'</div>';

  return title(t('settings'),ar?'المظهر واللغة والحساب.':'Appearance, language and account.')+
  '<div class="grid c2 settings-grid">'+

  '<article class="card settings-card"><div class="settings-head"><span class="settings-ico">'+icon('contrast')+'</span><div><h3>'+(ar?'المظهر':'Appearance')+'</h3><p class="muted">'+(ar?'اختر شكل الموقع':'Pick how the site looks')+'</p></div></div>'+
    row(ar?'الوضع':'Theme',ar?'فاتح أو غامق أو حسب جهازك':'Light, dark, or follow your device',
      seg([['dark',ar?'غامق':'Dark'],['light',ar?'فاتح':'Light'],['system',ar?'النظام':'System']],S.theme,'setTheme'))+
  '</article>'+

  '<article class="card settings-card"><div class="settings-head"><span class="settings-ico">'+icon('globe')+'</span><div><h3>'+(ar?'اللغة':'Language')+'</h3><p class="muted">'+(ar?'لغة الواجهة':'Interface language')+'</p></div></div>'+
    row(ar?'اللغة':'Language',ar?'العربية بتخلي الصفحة من اليمين للشمال':'Arabic flips the page right to left',
      seg([['ar','العربية'],['en','English']],S.lang,'setLang'))+
  '</article>'+

  (S.me
    ?'<article class="card settings-card account-card"><div class="settings-head"><span class="settings-ico">'+icon('user')+'</span><div><h3>'+(ar?'الحساب':'Account')+'</h3><p class="muted">'+esc(S.me.display_name||'')+' · '+esc(roleLabel(S.me.role))+'</p></div></div>'+accountSection(ar)+
      '<div class="actions-row" style="margin-top:12px"><button class="btn ghost" onclick="passwordModal()">'+(ar?'تغيير كلمة السر':'Change password')+'</button><button class="btn danger" onclick="logout()">'+t('logout')+'</button></div>'+
    '</article>'
    :'<article class="card settings-card"><div class="settings-head"><span class="settings-ico">'+icon('user')+'</span><div><h3>'+(ar?'الحساب':'Account')+'</h3><p class="muted">'+(ar?'مش مسجل دخول':'You are not signed in')+'</p></div></div>'+
      row(ar?'الحساب':'Account',ar?'سجّل دخولك عشان تحفظ امتحاناتك ونتايجك.':'Sign in to keep your exams and results.',(ar?'ضيف':'Guest'))+
      '<div class="actions-row" style="margin-top:12px"><button class="btn primary" onclick="loginModal()">'+(ar?'تسجيل الدخول':'Sign in')+'</button><button class="btn ghost" onclick="signupModal()">'+(ar?'إنشاء حساب':'Create account')+'</button></div>'+
    '</article>')+

  '</div>';
}


/* ===== Settings -> Account ===== */
// One source of truth for the section: /api/account. It is fetched when the
// Settings screen opens and again after every change, so what is on screen is
// what the server just said.
function accountData(){
  if(!S.account){
    const me=S.me||{};
    return {
      username:me.username||null,displayName:me.display_name||'',email:me.email||null,
      emailVerified:Number(me.email_verified)===1,
      phone:me.phone||null,phoneVerified:Number(me.phone_verified)===1,
      google:{linked:Boolean(me.google_email),email:me.google_email||null,verified:Number(me.google_verified)===1},
      canChangeUsername:true,usernameNextChangeAt:me.username_changed_at?null:null,usernameCooldownHours:24,loaded:false
    };
  }
  return S.account;
}
function accountWhenText(iso,ar){
  const ms=new Date(iso).getTime()-Date.now();
  if(!Number.isFinite(ms)||ms<=0)return null;
  const mins=Math.ceil(ms/60000);
  const h=Math.floor(mins/60),m=mins%60;
  const en=h?(h+'h'+(m?' '+m+'m':'')):(m+'m');
  const arT=h?(h+' ساعة'+(m?' و'+m+' دقيقة':'')):(m+' دقيقة');
  return ar?arT:en;
}
function acctBadgeHtml(label,tone){return '<span class="acct-badge '+tone+'">'+label+'</span>'}
// The Email row and the Google row are the two places that carry verification
// state, so both are rendered from one helper: a live refresh swaps exactly
// these two blocks and nothing else.
function emailStateHtml(a){
  const ar=S.lang==='ar';
  const g=(a&&a.google)||{};
  if(!a||!a.email)return '<span class="muted">'+(ar?'مفيش إيميل':'No email')+'</span>';
  const ok=Boolean(a.emailVerified||g.linked);
  return ok
    ?acctBadgeHtml(ar?'موثّق':'Verified','ok')
    :acctBadgeHtml(ar?'غير موثّق':'Not Verified','warn')+'<button class="btn ghost acct-mini" type="button" onclick="emailVerify(this)">'+(ar?'تأكيد':'Verify')+'</button>';
}
function googleStateHtml(g,ar){
  if(!g||!g.linked)return '<button class="btn ghost acct-mini" type="button" onclick="googleLink()">'+(ar?'ربط جوجل':'Link Google')+'</button>';
  const ok=Boolean(g.verified||g.linked);
  return '<div class="acct-google"><div class="acct-google-mail" dir="ltr">'+esc(g.email||'')+'</div>'
    +(ok
      ?acctBadgeHtml(ar?'موثّق':'Verified','ok')
      :acctBadgeHtml(ar?'غير موثّق':'Not Verified','warn')+'<button class="btn ghost acct-mini" type="button" onclick="googleVerify(this)">'+(ar?'تأكيد':'Verify')+'</button>')
    +'<button class="btn ghost acct-mini" type="button" onclick="googleUnlink(this)">'+(ar?'فك الربط':'Unlink')+'</button></div>';
}
function accountSection(ar){
  const a=accountData();
  const locked=!a.canChangeUsername;
  const when=locked?accountWhenText(a.usernameNextChangeAt,ar):null;
  const phone=a.phone||'';
  const g=a.google||{};
  // A linked Google account already proved an address with Google, so it counts
  // as verified and never asks for the email link again.
  const emailVerified=Boolean(a.emailVerified||g.linked);
  const badge=(label,tone)=>'<span class="acct-badge '+tone+'">'+label+'</span>';
  const googleRight=googleStateHtml(g,ar);

  return '<div class="acct-rows">'

    +'<div class="acct-row"><div class="acct-label"><b>'+(ar?'اسم المستخدم':'Username')+'</b>'
      +'<small>'+(locked
        ?(ar?'تقدر تغيّره تاني بعد ':'You can change it again in ')+(when||'')
        :(ar?'تقدر تغيّره مرة كل 24 ساعة':'You can change this once every 24 hours'))+'</small></div>'
      +'<div class="acct-control"><input id="acctUsername" type="text" value="'+esc(a.username||'')+'" autocomplete="username" autocapitalize="none" spellcheck="false" '+(locked?'disabled':'')+'>'
      +'<button class="btn primary acct-mini" type="button" onclick="saveUsername(this)" '+(locked?'disabled':'')+'>'+(ar?'حفظ':'Save')+'</button></div></div>'

    +'<div class="acct-row"><div class="acct-label"><b>'+(ar?'الاسم الظاهر':'Display name')+'</b>'
      +'<small>'+(ar?'الاسم اللي بيظهر للطلاب':'The name students see')+'</small></div>'
      +'<div class="acct-control"><input id="acctDisplayName" type="text" value="'+esc(a.displayName||'')+'" maxlength="120" autocomplete="name">'
      +'<button class="btn primary acct-mini" type="button" onclick="saveDisplayName(this)">'+(ar?'حفظ':'Save')+'</button></div></div>'

    +'<div class="acct-row"><div class="acct-label"><b>'+(ar?'رقم الموبايل':'Phone number')+'</b>'
      +'<small>'+(ar?'الرقم مربوط بحسابك ومش بيتغيّر':'Tied to your account and cannot be changed')+'</small></div>'
      +'<div class="acct-control"><div class="acct-static" dir="ltr">'+esc(phone||'—')+'</div>'
      +(a.phoneVerified?badge(ar?'موثّق':'Verified','ok'):badge(ar?'غير موثّق':'Not Verified','warn'))+'</div></div>'

    +'<div class="acct-row"><div class="acct-label"><b>'+(ar?'الإيميل':'Email')+'</b>'
      +'<small>'+(ar?'الإيميل اللي سجلت بيه':'The address you signed up with')+'</small></div>'
      +'<div class="acct-control"><div class="acct-static" dir="ltr">'+esc(a.email||'—')+'</div>'
      +'<div class="acct-state" id="acctEmailState">'+emailStateHtml(a)+'</div>'
      +'</div></div>'

    +'<div class="acct-row acct-row-google"><div class="acct-label"><b>'+(ar?'حساب جوجل':'Google account')+'</b>'
      +'<small>'+(ar?'اربط جوجل عشان تدخل بيه':'Link Google to sign in with it')+'</small></div>'
      +'<div class="acct-control acct-control-google" id="acctGoogleState">'+googleRight+'</div></div>'

    +'</div>';
}
async function loadAccount(force){
  if(!S.me)return;
  if(S.account&&!force)return;
  try{const d=await api('/api/account');S.account=d.account||null;render()}
  catch(e){console.error('account load failed',e.message)}
}
// Verifying the email happens in the inbox tab, so the app has to notice the
// moment it is back in front and swap the badge in place. No reload, and no full
// re-render, so whatever is half-typed in Settings survives.
let accountLiveBusy=false;
async function refreshAccountLive(){
  if(!S.me||accountLiveBusy)return;
  const view=String(S.view||'');
  const onSettings=view==='settings';
  const onAdminAccounts=view==='admin:accounts';
  if(!onSettings&&!onAdminAccounts)return;
  accountLiveBusy=true;
  try{
    if(onSettings){
      const d=await api('/api/account',{cache:'no-store'});
      const next=d.account||null;
      const before=S.account?Boolean(S.account.emailVerified||(S.account.google||{}).linked):false;
      const beforeGoogle=S.account?Boolean((S.account.google||{}).verified||(S.account.google||{}).linked):false;
      S.account=next;
      if(!next)return;
      const after=Boolean(next.emailVerified||(next.google||{}).linked);
      const afterGoogle=Boolean((next.google||{}).verified||(next.google||{}).linked);
      const ar=S.lang==='ar';
      const box=document.getElementById('acctEmailState');
      if(box&&after!==before)box.innerHTML=emailStateHtml(next);
      const gbox=document.getElementById('acctGoogleState');
      if(gbox&&afterGoogle!==beforeGoogle)gbox.innerHTML=googleStateHtml(next.google||{},ar);
      if(after!==before&&after&&S.me)S.me.email_verified=1;
    }else{
      await loadAccounts();
    }
  }catch(e){}
  finally{accountLiveBusy=false}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshAccountLive()});
window.addEventListener('focus',refreshAccountLive);
window.addEventListener('pageshow',e=>{if(e.persisted)refreshAccountLive()});
function accountMsg(text){toast(text)}
async function saveUsername(btn){
  const el=$('#acctUsername');
  // Capitals are kept exactly as typed; the server compares usernames ignoring case.
  const value=String(el?.value||'').trim();
  if(!value)return accountMsg('Enter a username');
  if(btn){btn.disabled=true;btn.dataset.label=btn.dataset.label||btn.textContent;btn.textContent='…'}
  try{
    const d=await api('/api/account/username',{method:'PATCH',body:JSON.stringify({username:value})});
    S.account=d.account;if(S.me)S.me.username=d.account.username;render();
    accountMsg(S.lang==='ar'?'تم تغيير اسم المستخدم':'Username updated');
  }catch(e){
    accountMsg(e.message||'Could not change the username');
    if(e.status===429)loadAccount(true);
  }finally{if(btn){btn.disabled=false;btn.textContent=btn.dataset.label||'Save'}}
}
async function saveDisplayName(btn){
  const value=String($('#acctDisplayName')?.value||'').trim();
  if(value.length<2)return accountMsg('Display name is too short');
  if(btn){btn.disabled=true;btn.dataset.label=btn.dataset.label||btn.textContent;btn.textContent='…'}
  try{
    const d=await api('/api/account/display-name',{method:'PATCH',body:JSON.stringify({displayName:value})});
    S.account=d.account;if(S.me)S.me.display_name=d.account.displayName;render();
    accountMsg(S.lang==='ar'?'تم تغيير الاسم':'Display name updated');
  }catch(e){accountMsg(e.message||'Could not change the display name')}
  finally{if(btn){btn.disabled=false;btn.textContent=btn.dataset.label||'Save'}}
}
function googleLink(){location.href='/api/auth/google/start?flow=link'}
// Verifying the address the person signed up with. The modal only says a
// message went out: the badge flips when the link in that message is opened.
async function emailVerify(btn){
  const ar=S.lang==='ar';
  const label=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='…'}
  try{
    const d=await api('/api/account/email/verify',{method:'POST'});
    if(d.alreadyVerified){
      await loadAccount(true);
      accountMsg(ar?'الإيميل ده متأكد بالفعل':'That email is already verified');
    }else{
      emailSentModal(d.email||(S.account&&S.account.email)||'',ar);
    }
  }catch(e){
    accountMsg(e.message||(ar?'مش عرفنا نبعت الرسالة':'Could not send the email'));
  }finally{
    if(btn){btn.disabled=false;btn.textContent=label||(ar?'تأكيد':'Verify')}
  }
}
function emailSentModal(email,ar){
  const arT=ar===undefined?S.lang==='ar':ar;
  modal('<div class="modalhead"><h2>'+(arT?'شوف بريدك':'Check your inbox')+'</h2><button class="close" onclick="b4Close()">×</button></div>'
    +'<div class="verify-sent"><div class="verify-sent-ico">✉</div>'
    +'<p>'+(arT?'بعتنا رسالة تأكيد على ':'We sent a verification link to ')
      +'<b dir="ltr">'+esc(email||'')+'</b>'
      +(arT?'. افتح اللينك اللي فيها عشان نتأكد من الإيميل.':'. Open it to confirm this address.')+'</p>'
    +'<p class="muted">'+(arT?'لو مش لاقيها، بص في الـ Spam أو الـ Junk.':'Can\'t find it? Look in your SPAM or junk folder.')+'</p>'
    +'<button class="btn primary" type="button" onclick="b4Close()">'+(arT?'تمام':'Got it')+'</button></div>');
}
async function googleUnlink(btn){
  const ar=S.lang==='ar';
  const ok=await confirmAction(ar?'فك ربط حساب جوجل؟':'Unlink your Google account?',{title:ar?'فك الربط':'Unlink Google',confirmText:ar?'فك الربط':'Unlink'});
  if(!ok)return;
  if(btn)btn.disabled=true;
  try{const d=await api('/api/account/google/unlink',{method:'POST'});S.account=d.account;if(S.me){S.me.google_email=null;S.me.google_verified=0}render();accountMsg(ar?'تم فك الربط':'Google unlinked')}
  catch(e){accountMsg(e.message||'Could not unlink')}
  finally{if(btn)btn.disabled=false}
}
async function googleVerify(btn){
  const ar=S.lang==='ar';
  if(btn){btn.disabled=true;btn.dataset.label=btn.dataset.label||btn.textContent;btn.textContent='…'}
  try{
    const d=await api('/api/account/google/verify',{method:'POST'});
    accountMsg((ar?'بعتنالك لينك تأكيد على ':'Verification link sent to ')+(d.email||'')+(ar?'. لو مجالكش، بص في الـSpam.':'. If it does not arrive, check Spam.'));
  }catch(e){accountMsg(e.message||'Could not send the verification email')}
  finally{if(btn){btn.disabled=false;btn.textContent=btn.dataset.label||(ar?'تأكيد':'Verify')}}
}
// Google sends the browser back here with a result in the query string.
// The reset email's button opens /?reset=<login>&code=1234. Drop the code into
// the boxes and check it straight away, so the person lands on "choose a new
// password" instead of retyping four digits.
function handleResetLink(){
  const params=new URLSearchParams(location.search);
  const login=params.get('reset');
  if(!login)return false;
  const code=String(params.get('code')||'').replace(/\D/g,'').slice(0,4);
  const clean=new URL(location.href);
  clean.searchParams.delete('reset');clean.searchParams.delete('code');clean.searchParams.delete('ch');
  history.replaceState(history.state||{},'',clean.pathname+clean.search+clean.hash);
  const st=resetState();
  // This link only ever arrives in the email, so the code it carries is an email
  // code. Saying so is what keeps it out of the WhatsApp codes, which is why the
  // prefilled code used to come back as wrong while typing it by hand worked.
  const channel=params.get('ch')==='whatsapp'?'whatsapp':'email';
  st.step=2;st.login=login;st.code=code;st.verified=false;st.busy=false;st.channel=channel;
  st.phoneHint='';
  st.emailHint=(channel==='email'&&/@/.test(String(login||'')))?String(login):'';
  let tries=0;
  const tick=()=>{
    tries+=1;
    if(tries>40)return;
    if(!document.getElementById('rs0')){S.view='reset';render();setTimeout(tick,120);return}
    if(code.length===4){
      [0,1,2,3].forEach(i=>{const el=document.getElementById('rs'+i);if(el){el.value=code[i];el.classList.add('filled')}});
      const last=document.getElementById('rs3');if(last)last.focus();
      setTimeout(()=>resetCheckCode(null),260);
    }
  };
  setTimeout(tick,60);
  return true;
}
function handleGoogleResult(){
  const params=new URLSearchParams(location.search);
  const result=params.get('google');
  if(!result)return;
  const clean=new URL(location.href);clean.searchParams.delete('google');history.replaceState(history.state||{},'',clean.pathname+clean.search+clean.hash);
  const ar=S.lang==='ar';
  const messages={
    signedin:ar?'تم تسجيل الدخول بجوجل':'Signed in with Google',
    linked:ar?'تم ربط حساب جوجل. محتاج تأكيد على الإيميل.':'Google linked. Verify it from the email we send you.',
    new:ar?'مفيش حساب على الموقع بالإيميل ده، يلا نعمله دلوقتي.':'That Google address has no account yet. Let us create one.',
    noaccount:ar?'مفيش حساب على الموقع بالإيميل ده، يلا نعمله دلوقتي.':'That Google address has no account yet. Let us create one.',
    inuse:ar?'حساب جوجل ده مربوط بحساب تاني.':'That Google account is already linked to another user.',
    cancelled:ar?'تم إلغاء تسجيل الدخول بجوجل':'Google sign-in was cancelled',
    unconfigured:ar?'الدخول بجوجل مش متظبط على السيرفر لسه':'Google sign-in is not configured on the server yet',
    invalid:ar?'الطلب ده مش صالح. جرّب تاني.':'That sign-in request was not valid. Try again.',
    failed:ar?'مش عرفنا نكمل مع جوجل. جرّب تاني.':'Could not complete Google sign-in. Try again.',
    signin:ar?'سجّل دخولك الأول بعدين اربط جوجل':'Sign in first, then link Google'
  };
  const text=messages[result]||'Google sign-in problem';
  if(result==='signedin'||result==='linked'){loadMe().then(()=>{if(S.me)loadAccount(true)}).catch(()=>{});}
  // No account on that Google address: open the sign-up form with the Google
  // name and address already in it. The address comes back from the session, not
  // from the URL, so nothing here can be typed in by hand.
  if(result==='new'||result==='noaccount'){
    setTimeout(()=>accountMsg(text),120);
    startGoogleSignup();
    return;
  }
  setTimeout(()=>accountMsg(text),120);
}

let lastAnimatedView=null;
function animatePageEntrance(force=false){
  const root=$('#content');if(!root||(!force&&lastAnimatedView===S.view))return;
  lastAnimatedView=S.view;
  const page=root.firstElementChild;
  if(page){page.classList.remove('b4-page-enter');void page.offsetWidth;page.classList.add('b4-page-enter');}
  root.querySelectorAll('.card,.hero,.title,.grid > article').forEach((el,i)=>{el.classList.remove('b4-stagger-in');el.style.setProperty('--b4-enter-delay',Math.min(i,9)*30+'ms');void el.offsetWidth;el.classList.add('b4-stagger-in')});
}
function morphHtml(root,html){
  if(!root)return;
  const template=document.createElement('template');template.innerHTML=String(html??'');
  const key=n=>n.nodeType===1?(n.getAttribute('data-live-id')||n.id||n.getAttribute('data-v')||''):'';
  const compatible=(a,b)=>a&&b&&a.nodeType===b.nodeType&&(a.nodeType!==1||a.tagName===b.tagName);
  const sync=(oldNode,newNode)=>{
    if(oldNode.nodeType===3||oldNode.nodeType===8){if(oldNode.nodeValue!==newNode.nodeValue){const p=oldNode.parentElement,np=newNode.parentElement;if(!(p?.hasAttribute('data-stat-count')&&p.getAttribute('data-stat-count')===np?.getAttribute('data-stat-count')))oldNode.nodeValue=newNode.nodeValue}return}
    if(oldNode.nodeType!==1)return;
    const active=oldNode===document.activeElement,keepValue=active&&('value'in oldNode),value=keepValue?oldNode.value:null,keepChecked=active&&('checked'in oldNode),checked=keepChecked?oldNode.checked:null,st=oldNode.scrollTop,sl=oldNode.scrollLeft;
    [...oldNode.attributes].forEach(a=>{if(!newNode.hasAttribute(a.name))oldNode.removeAttribute(a.name)});
    [...newNode.attributes].forEach(a=>{if(oldNode.getAttribute(a.name)!==a.value)oldNode.setAttribute(a.name,a.value)});
    children(oldNode,newNode);
    if(keepValue)oldNode.value=value;if(keepChecked)oldNode.checked=checked;
    if(st)oldNode.scrollTop=st;if(sl)oldNode.scrollLeft=sl;
  };
  const children=(oldParent,newParent)=>{
    const olds=[...oldParent.childNodes],news=[...newParent.childNodes],keyed=new Map(),used=new Set();
    olds.forEach(n=>{const k=key(n);if(k)keyed.set(k,n)});
    news.forEach((fresh,i)=>{
      const k=key(fresh);let match=k?keyed.get(k):null;
      if(match&&!compatible(match,fresh))match=null;
      if(!match){const at=olds[i];if(at&&!used.has(at)&&!key(at)&&compatible(at,fresh))match=at}
      if(!match&&!k)match=olds.find(n=>!used.has(n)&&!key(n)&&compatible(n,fresh))||null;
      if(match){used.add(match);sync(match,fresh);const at=oldParent.childNodes[i];if(at!==match)oldParent.insertBefore(match,at||null)}
      else{const clone=fresh.cloneNode(true);oldParent.insertBefore(clone,oldParent.childNodes[i]||null);used.add(clone)}
    });
    [...oldParent.childNodes].forEach(n=>{if(!used.has(n))n.remove()});
  };
  children(root,template.content);
}
function homeV(){
  const isTaker=!!S.me&&String(S.me.role||'')==='TAKER';
  const takeCard='<div class="card"><h3>Take an exam</h3><p class="muted">Open the link your examiner sent you, or type the exam code.</p>'+
  '<form class="form" onsubmit="joinByCode(event)"><label>Exam code<input id="joinCode" placeholder="e.g. K7QM3P" autocomplete="off" required></label><button class="btn primary">Open exam</button></form></div>';
  const sideCard=S.me
    ?(isTaker
      ?'<div class="card"><h3>My results</h3><p class="muted">Every exam you sat, with its grade.</p>'+
        '<div class="actions-row"><button class="btn primary" onclick="go(\'results\')">My results</button></div></div>'
      :'<div class="card"><h3>Create exams</h3><p class="muted">Create Your Exam and Share it</p>'+
        '<div class="actions-row"><button class="btn primary" onclick="createExamFromHome()">Create Exam</button></div></div>')
    :'<div class="card"><h3>Create exams</h3><p class="muted">Sign in to build exams, share them and see every submission and score.</p>'+
      '<div class="actions-row"><button class="btn primary" onclick="loginModal()">Sign in</button><button class="btn ghost" onclick="signupModal()">Create account</button></div></div>';
  const stats='<div class="home-stats">'
    +'<article class="card home-stat"><span class="home-stat-ico">'+icon('exam')+'</span><div><b id="statExams">0</b><span>Exams</span></div></article>'
    +'<article class="card home-stat"><span class="home-stat-ico">'+icon('book')+'</span><div><b id="statQuestions">0</b><span>Questions</span></div></article>'
    +'<article class="card home-stat"><span class="home-stat-ico">'+icon('users')+'</span><div><b id="statUsers">0</b><span>Users</span></div></article>'
    +'</div>';
  return title('امتحني شكرا','')+
  stats+'<div class="grid c2">'+takeCard+sideCard+'</div>'+
  '<div class="home-footer-link"><button class="btn ghost" onclick="go(\'developers\')">⌘ Developers</button></div>';
}

// Home counters: fetched once, then counted up from zero every time Home opens.
async function loadHomeStats(){
  if(!$('#statExams')&&!$('#statQuestions')&&!$('#statUsers'))return;
  const fresh=S.homeStats&&(Date.now()-Number(S.homeStatsAt||0)<60000);
  if(!fresh){
    try{
      const d=await api('/api/public/stats',{cache:'no-store'});
      S.homeStats={exams:Number(d.exams)||0,questions:Number(d.questions)||0,users:Number(d.users)||0};
    }catch(e){
      S.homeStats=S.homeStats||{exams:0,questions:0,users:0};
    }
    S.homeStatsAt=Date.now();
  }
  const s=S.homeStats||{};
  countUpTo($('#statExams'),s.exams);
  countUpTo($('#statQuestions'),s.questions);
  countUpTo($('#statUsers'),s.users);
}
function countUpTo(el,to){
  if(!el)return;
  const target=Math.max(0,Number(to)||0);
  const done=()=>{el.textContent=target.toLocaleString('en-US')};
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
  if(el._b4CountRaf)cancelAnimationFrame(el._b4CountRaf);
  const started=performance.now(),run=900;
  el.textContent='0';
  const tick=now=>{
    const p=Math.min(1,(now-started)/run);
    const eased=1-Math.pow(1-p,3);
    el.textContent=Math.round(target*eased).toLocaleString('en-US');
    if(p<1)el._b4CountRaf=requestAnimationFrame(tick);
    else{done();el._b4CountRaf=0}
  };
  el._b4CountRaf=requestAnimationFrame(tick);
}

// From Home: open My exams and put the create-exam form in front of the person.
function createExamFromHome(){
  go('exams');
  setTimeout(()=>{try{examEdit()}catch(e){toast(e.message||'Could not open the exam form')}},80);
}

/* ===== /e/<CODE>: the page a link or a QR lands a student on =====
   It has four states: still checking the code, the exam found and open, no exam
   with that code, and the request itself failing. Before this, a code that
   matched nothing fell through to the normal entry page with an empty exam, so a
   mistyped code looked like a real exam that had closed. */
function joinStateCard(o){
  return '<div class="exam-locked-page"><div class="exam-state-card'+(o.tone?' '+o.tone:'')+'">'+
  '<div class="exam-state-icon">'+icon(o.icon||'exam')+'</div>'+
  '<span class="eyebrow">'+o.eyebrow+'</span>'+
  '<h2>'+o.heading+'</h2>'+
  '<p class="muted">'+o.body+'</p>'+
  (o.chip?'<div class="exam-state-chip">'+o.chip+'</div>':'')+
  (o.extra||'')+
  (o.actions?'<div class="exam-state-actions">'+o.actions+'</div>':'')+
  '</div></div>';
}

function joinLoadingV(){
  return joinStateCard({icon:'exam',eyebrow:'OPENING EXAM',heading:'Opening exam…',body:'One moment while we load it.'});
}

// No exam has this code. No name field and no Start button: there is nothing to
// start. The code box lets the student retype one without leaving the page.
function joinMissingV(){
  const code=String(S.joinCode||'').toUpperCase();
  return joinStateCard({
    icon:'exam',
    eyebrow:'EXAM NOT FOUND',
    heading:'No exam has that code',
    body:'Check the link or the code your examiner gave you, then try again.',
    chip:code?esc(code):'',
    extra:'<form class="form exam-state-form" onsubmit="joinByCode(event)"><label>Exam code<input id="joinCode" placeholder="e.g. K7QM3P" autocomplete="off" required></label><button class="btn primary">Open exam</button></form>',
    actions:'<button class="btn ghost" onclick="go(\'exams\')">Back to Exams</button>'
  });
}

// The exam exists but its window is over, or has not started yet. Again no name
// field and no Start button, plus the time that matters for that state.
function joinClosedV(e,status){
  const scheduled=status==='SCHEDULED';
  const when=scheduled?e.starts_at:e.ends_at;
  const stamp=when?esc((scheduled?'Opens ':'Closed ')+examSecurityTime(when)):'';
  return joinStateCard({
    tone:'is-closed',
    icon:'lock',
    eyebrow:scheduled?'NOT OPEN YET':'EXAM CLOSED',
    heading:scheduled?'This exam has not opened yet':'This exam is closed',
    body:scheduled?'Come back when your examiner says it is time.':'It is past its end time, so nobody can start it now.',
    chip:esc(e.title||''),
    extra:stamp?'<div class="exam-state-when">'+stamp+'</div>':'',
    actions:'<button class="btn ghost" onclick="go(\'exams\')">Back to Exams</button>'
  });
}

// The request failed before we knew anything about the code (offline, server
// down, 500). Different from a code that does not exist.
function joinErrorV(){
  return joinStateCard({
    tone:'is-error',
    icon:'warning',
    eyebrow:'COULD NOT OPEN',
    heading:'We could not load this exam',
    body:'Check your connection and try again.',
    chip:esc(String(S.joinCode||'')),
    actions:'<button class="btn primary" onclick="joinLookup(S.joinCode)">Try again</button><button class="btn ghost" onclick="go(\'exams\')">Back to Exams</button>'
  });
}

function joinV(){
  const state=S.joinState||'loading';
  const e=S.joinExam;
  if(state==='missing')return joinMissingV();
  if(state==='error')return joinErrorV();
  if(state==='loading'||!e)return joinLoadingV();
  if(e.attempt)return joinAttemptV(e,e.attempt);
  const status=String(e.status||'OPEN');
  if(status!=='OPEN')return joinClosedV(e,status);
  return title(esc(e.title||'Exam'),esc(e.description||'Write your name to start.'))+
  '<div class="grid c2"><div class="card"><h3>Before you start</h3><p class="muted exam-meta" dir="ltr">'+Number(e.question_count||0)+' questions'+
  (e.duration_minutes?' · '+Number(e.duration_minutes)+' minutes':'')+'</p>'+
  '<div class="card notice">Stay on this screen. If you leave, your attempt locks and your examiner has to unlock it. Your answers save as you type.</div>'+
  '<form class="form" onsubmit="beginTakerExam(event,'+Number(e.id||0)+')"><label>Your name<input id="takerName" autocomplete="name" required minlength="2" maxlength="120" placeholder="Full name"></label>'+
  '<button class="btn primary">Start exam</button></form></div>'+
  '<div class="card"><h3>How it works</h3><ul class="muted"><li>MCQ and True/False are graded automatically.</li><li>Short and Long answers are marked by your examiner.</li><li>Your result appears as soon as you submit.</li></ul></div></div>';
}

async function joinByCode(event){
  if(event)event.preventDefault();
  const code=String($('#joinCode')?.value||S.joinCode||'').trim().toUpperCase();
  if(!code)return toast('Type the exam code');
  await joinLookup(code);
}

async function joinLookup(code){
  const wanted=String(code||'').trim().toUpperCase();
  S.joinState='loading'; S.joinExam=null; S.joinCode=wanted; S.view='join';
  render();
  try{
    const d=await api('/api/public/exams/'+encodeURIComponent(wanted));
    // The server also returns the viewer's own attempt, if they already sat this
    // exam: keep it on the exam so the page shows the result instead of the name form.
    const exam=d.exam||{};
    S.joinExam={...exam,attempt:d.attempt||exam.attempt||null};
    S.joinCode=String(exam.code||wanted).toUpperCase();
    S.joinState='ready';
    history.replaceState({...(history.state||{}),b4View:'join'},'','/e/'+S.joinCode);
    render();
  }catch(e){
    // 404 is the server saying no exam has that code. Anything else (offline,
    // server error) is a failure to ask, which is a different message.
    S.joinExam=null;
    S.joinState=Number(e&&e.status)===404?'missing':'error';
    render();
  }
}

function openExamPublic(code){ joinLookup(code); }

/* ===== Opening a link for an exam you already sat: show the grade ===== */
// mm:ss for a frozen or running clock, or '' when there is no clock to show.
// The label shown next to an account. A creator account reads "User", the same
// word the accounts table uses for that role; the site never puts the raw role
// name on screen.
function roleLabel(role){
  const r=String(role||'').toUpperCase();
  if(r==='CREATOR')return S.lang==='ar'?'مستخدم':'User';
  return role?String(role):'';
}
function joinClockLeft(ms){
  if(ms===null||ms===undefined||ms==='')return '';
  const n=Number(ms);
  if(!Number.isFinite(n))return '';
  const total=Math.max(0,Math.floor(n/1000)),m=Math.floor(total/60),s=total%60;
  return m+':'+String(s).padStart(2,'0');
}
function joinAttemptV(e,a){
  const ar=S.lang==='ar';
  const status=String(a.status||''),waiting=Number(a.waiting||0);
  const submitted=status==='SUBMITTED'||status==='REVIEWED';
  let badge='';
  if(status==='STARTED')badge='<span class="badge live">'+(ar?'شغال دلوقتي':'In progress')+'</span>';
  else if(status==='LOCKED')badge='<span class="badge warn">'+(ar?'مقفول':'Locked')+'</span>';
  else if(waiting)badge='<span class="badge waiting">'+(ar?'في انتظار التصحيح':'Waiting For Correct')+'</span>';
  else if(submitted)badge='<span class="badge good">'+(ar?'مصحح':'Graded')+'</span>';
  let body='';
  if(submitted){
    body='<div class="exam-result-page"><div class="score-wrap"><div class="score-ring'+(waiting?' waiting':'')+'" style="--score:'+Number(a.percent||0)+'"><svg viewBox="0 0 120 120"><circle class="score-bg" cx="60" cy="60" r="50"></circle>'+(waiting?'':'<circle class="score-value" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="'+Number(a.percent||0)+' 100"></circle>')+'</svg><div class="score-number'+(waiting?' waiting':'')+'">'+(waiting?'Waiting For Correct<small>'+(ar?'لسه ما اتصححش':'Not graded yet')+'</small>':Number(a.percent||0)+'%<small dir="ltr">'+Number(a.earned||0)+' / '+Number(a.total||0)+' '+(ar?'درجة':'points')+'</small>')+'</div></div><h2>'+(ar?'انت عملت الامتحان ده خلاص':'You already took this exam')+'</h2><p class="muted">'+(ar?'دي درجتك، مش هيتطلب منك تكتب اسمك تاني.':'Here is your grade. You do not need to enter your name again.')+'</p>'+(waiting?'<p class="waiting-note">'+Number(waiting)+' '+(ar?'سؤال في انتظار تصحيح المدرس. الدرجة بتتحدث لوحدها.':(waiting===1?'answer is':'answers are')+' waiting for your teacher to correct. Your grade updates by itself once they do.')+'</p>':'')+'<div class="exam-result-actions"><button class="btn primary" onclick="loadStudentExamAnswers('+Number(e.id)+')">'+(ar?'شوف الإجابات':'View answers')+'</button><button class="btn ghost" onclick="go(\'results\')">'+(ar?'نتائجي':'My results')+'</button></div></div></div>';
  }else if(status==='LOCKED'){
    // The clock stopped when the attempt locked; show the student exactly where
    // it stopped, so they know what waits for them when it is reopened.
    const frozen=joinClockLeft(a.remaining_ms);
    body='<div class="card notice">'+(ar?'المحاولة دي مقفولة. كلّم المدرس يفتحها لك.':'This attempt is locked. Ask your examiner to unlock it.')+'</div>'
      +(frozen?'<div class="exam-frozen"><span class="exam-frozen-clock" dir="ltr">'+frozen+'</span><div><b>'+(ar?'وقتك متجمد هنا':'Your clock is frozen here')+'</b><small class="muted">'+(ar?'الوقت مش بيعدي وانت بره. لما المدرس يفتح المحاولة هتكمل من نفس اللحظة دي بالظبط.':'The clock is not running while you are out. When your examiner reopens the attempt you carry on from exactly this point.')+'</small></div></div>':'')
      +'<div class="actions-row"><button class="btn ghost" onclick="go(\'results\')">'+(ar?'نتائجي':'My results')+'</button></div>';
  }else{
    body='<div class="card notice">'+(ar?'انت بدأت الامتحان ده ولسه ما سلمتوش.':'You started this exam and have not submitted it yet.')+'</div><div class="actions-row"><button class="btn primary" onclick="startExam('+Number(e.id)+',\''+String(a.taker_name||'').replace(/'/g,'')+'\')">'+(ar?'كمّل الامتحان':'Continue exam')+'</button><button class="btn ghost" onclick="go(\'results\')">'+(ar?'نتائجي':'My results')+'</button></div>';
  }
  return title(esc(e.title||'Exam'),esc(e.description||''))+'<div class="join-attempt">'+badge+body+'</div>';
}

/* ===== My results: every exam this person sat, with the grade ===== */
function resultsV(){
  const ar=S.lang==='ar';
  return title(ar?'نتائجي':'My results',ar?'كل امتحان دخلته ودرجتك فيه.':'Every exam you sat, with the grade you got.')+'<div id="resultsRoot"><div class="card empty">Loading…</div></div>';
}
async function loadResults(){
  const r=$('#resultsRoot');if(!r)return;
  const ar=S.lang==='ar';
  try{
    const d=await api('/api/my/exams',{cache:'no-store'});
    const rows=d.attempts||[];
    if(!rows.length){r.innerHTML='<div class="card empty"><h3>'+(ar?'مفيش امتحانات لحد دلوقتي':'No exams yet')+'</h3><p class="muted">'+(ar?'أي امتحان تدخله هيظهر هنا بدرجته.':'Any exam you open appears here with its grade.')+'</p></div>';return}
    r.innerHTML='<div class="results-list">'+rows.map(a=>{
      const status=String(a.status||''),waiting=Number(a.waiting||0);
      const submitted=status==='SUBMITTED'||status==='REVIEWED';
      let badge='<span class="badge">'+(ar?'لسه ما بدأش':'Not started')+'</span>';
      if(status==='STARTED')badge='<span class="badge live">'+(ar?'شغال دلوقتي':'In progress')+'</span>';
      else if(status==='LOCKED')badge='<span class="badge warn">'+(ar?'مقفول':'Locked')+'</span>';
      else if(submitted&&waiting)badge='<span class="badge waiting">'+(ar?'في انتظار التصحيح':'Waiting For Correct')+'</span>';
      else if(submitted)badge='<span class="badge good">'+(ar?'مصحح':'Graded')+'</span>';
      const score=submitted?(waiting?'<div class="result-score waiting"><b>Waiting For Correct</b><small>'+(ar?'لسه المدرس ما صححهوش':'Not graded yet')+'</small></div>':'<div class="result-score"><b>'+Number(a.percent||0)+'%</b><small dir="ltr">'+Number(a.earned||0)+' / '+Number(a.total||0)+' '+(ar?'درجة':'points')+'</small></div>'):'';
      const name=String(a.taker_name||'').replace(/'/g,'');
      const actions=submitted?'<button class="btn primary" onclick="loadStudentExamAnswers('+Number(a.exam_id)+')">'+(ar?'شوف الإجابات':'View answers')+'</button>'
        :status==='STARTED'?'<button class="btn primary" onclick="startExam('+Number(a.exam_id)+',\''+name+'\')">'+(ar?'كمّل الامتحان':'Continue exam')+'</button>':'';
      return '<article class="card result-card"><div class="result-main"><div><b>'+esc(a.title||'Exam')+'</b><small class="muted" dir="ltr">'+esc(a.code||'')+'</small><div class="result-meta">'+badge+'<span class="muted" dir="ltr">'+esc(adminDate(a.submitted_at||a.started_at))+'</span></div></div>'+score+'</div>'+(waiting?'<p class="waiting-note">'+Number(waiting)+' '+(ar?'سؤال في انتظار تصحيح المدرس. الدرجة بتتحدث لوحدها.':(waiting===1?'answer is':'answers are')+' waiting for your teacher to correct. The grade updates by itself once they do.')+'</p>':'')+'<div class="actions-row">'+actions+'<button class="btn ghost" onclick="openExamPublic(\''+esc(a.code||'')+'\')">'+(ar?'افتح الامتحان':'Open exam')+'</button></div></article>';
    }).join('')+'</div>';
  }catch(e){r.innerHTML='<div class="card notice">'+esc(e.message||'Could not load your results')+'</div>'}
}

/* ===== Developers: the people behind the site ===== */
function developerImageUrl(url){
  const v=Number(window.devImageVersion||0);
  return v&&url&&url.indexOf('/api/developers/')===0?url+'?v='+v:url;
}
function developerStackList(value){
  return String(value||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,6);
}
function developerCardHTML(d,manage=false,index=0){
  const photo=developerImageUrl(d.avatar_url)||BROKEN_IMAGE_FALLBACK;
  const roles=[d.title,d.title2].filter(Boolean);
  const bio=String(d.bio||'').trim();
  const stack=developerStackList(d.stack);
  const banner=d.banner_url?esc(developerImageUrl(d.banner_url)):'';
  return '<article class="dev-card">'+
    '<div class="dev-band'+(banner?' has-banner':'')+'"'+(banner?' style="background-image:url(\''+banner+'\')"':'')+'></div>'+
    '<div class="dev-avatar-ring"><img class="dev-avatar" src="'+esc(photo)+'" alt="'+esc(d.name||'Developer')+'" loading="lazy"><i class="dev-dot" title="Active"></i></div>'+
    '<span class="dev-tag">DEVELOPER</span>'+
    '<h3 class="dev-name" dir="auto">'+esc(d.name||'')+'</h3>'+
    (roles.length?'<div class="dev-roles" dir="auto">'+roles.map(r=>'<span>'+esc(r)+'</span>').join('')+'</div>':'<div class="dev-roles"><span>Team member</span></div>')+
    (bio?'<p class="dev-bio" dir="auto">'+esc(bio)+'</p>':'')+
    (stack.length?'<div class="dev-stack" dir="auto">'+stack.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':'')+
    (d.link_url?'<a class="dev-cta" href="'+esc(d.link_url)+'" target="_blank" rel="noopener">Open profile ↗</a>':'<span class="dev-cta dev-cta-off">No link yet</span>')+
    (manage?'<div class="dev-actions"><button class="btn ghost" onclick="developerEdit('+Number(d.id)+')">Edit</button><button class="btn danger" onclick="developerDelete('+Number(d.id)+')">Delete</button></div>':'')+
    '</article>';
}
function developersV(){
  const ar=S.lang==='ar';
  return title(ar?'المطورون':'Developers','')+'<div id="developersRoot"><div class="card empty">Loading…</div></div>';
}
async function loadDevelopersPublic(){
  const r=$('#developersRoot');if(!r)return;
  const ar=S.lang==='ar';
  try{
    const d=await api('/api/developers',{cache:'no-store'});
    S.developers=d.developers||[];
    r.innerHTML=S.developers.length?'<div class="dev-grid">'+S.developers.map((x,i)=>developerCardHTML(x,false,i)).join('')+'</div>'
      :'<div class="card empty"><h3>'+(ar?'لا يوجد مطورون بعد':'No developers yet')+'</h3><p class="muted">'+(ar?'الفريق هيظهر هنا أول ما يتضاف.':'The team shows up here as soon as it is added.')+'</p></div>';
  }catch(e){r.innerHTML='<div class="card notice">'+esc(e.message||'Could not load the developers')+'</div>'}
}
async function adminDevelopers(){
  const r=$('#adminRoot');if(!r)return;
  const ar=S.lang==='ar';
  try{
    const d=await api('/api/admin/developers',{cache:'no-store'});
    S.developers=d.developers||[];
    r.innerHTML='<div class="head"><div><h3>'+(ar?'المطورون':'Developers')+'</h3><p class="muted">'+(ar?'الاسم والمسمى والصورة والرابط. اللي تضيفه هنا يظهر في صفحة Developers.':'Name, title, photo and profile link. What you add here appears on the Developers page.')+'</p></div><button class="btn primary" onclick="developerEdit()">＋ '+(ar?'إضافة مطور':'Add developer')+'</button></div>'+
      (S.developers.length?'<div class="dev-grid">'+S.developers.map((x,i)=>developerCardHTML(x,true,i)).join('')+'</div>'
        :'<div class="card empty">'+(ar?'لا يوجد مطورون بعد.':'No developers yet.')+'</div>');
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load the developers')+'</div>'}
}
function developerEdit(id,draft=null){
  const x=(S.developers||[]).find(d=>Number(d.id)===Number(id))||{};
  const v=draft||{title:x.title||'',title2:x.title2||'',name:x.name||'',linkUrl:x.link_url||'',bio:x.bio||'',stack:x.stack||''};
  const ar=S.lang==='ar';
  const ready=window.devPhotoDraft?URL.createObjectURL(window.devPhotoDraft):'';
  const bannerReady=window.devBannerDraft?URL.createObjectURL(window.devBannerDraft):'';
  const preview=ready?'<div class="dev-photo-ready"><img src="'+ready+'" alt=""><span>'+(ar?'الصورة جاهزة كده':'Photo ready')+'</span><button class="btn ghost" type="button" onclick="pickDeveloperPhotoStart('+(id||'null')+',null,\'photo\')">'+(ar?'تعديل القص':'Adjust')+'</button></div>':'';
  const bannerPreview=bannerReady?'<div class="dev-photo-ready dev-banner-ready"><img src="'+bannerReady+'" alt=""><span>'+(ar?'البانر جاهز كده':'Banner ready')+'</span><button class="btn ghost" type="button" onclick="pickDeveloperPhotoStart('+(id||'null')+',null,\'banner\')">'+(ar?'تعديل القص':'Adjust')+'</button></div>':'';
  modal('<div class="modalhead"><h2>'+(id?(ar?'تعديل مطور':'Edit developer'):(ar?'إضافة مطور':'Add developer'))+'</h2><button class="close" onclick="closeDeveloperEdit()">×</button></div>'+
    '<form class="form" onsubmit="saveDeveloper(event,'+(id||'null')+')">'+
    '<label>'+(ar?'المسمى / الدور':'Title / Role')+'<input id="devTitle" value="'+esc(v.title||'')+'" placeholder="Main Dev"></label>'+
    '<label>'+(ar?'المسمى / الدور 2':'Title / Role 2')+'<input id="devTitle2" value="'+esc(v.title2||'')+'" placeholder="Frontend Developer"></label>'+
    '<label>'+(ar?'الاسم':'Name')+'<input id="devName" value="'+esc(v.name||'')+'" placeholder="KAREEM" required></label>'+
    '<label>'+(ar?'رابط الملف الشخصي / Discord / GitHub':'Profile / Discord / GitHub link')+'<input id="devLink" type="url" value="'+esc(v.linkUrl||'')+'" placeholder="https://..."></label>'+
    '<label>'+(ar?'نبذة قصيرة':'Short bio')+'<input id="devBio" maxlength="300" value="'+esc(v.bio||'')+'" placeholder="'+(ar?'بيبني أدوات الامتحانات بلغة PHP':'Builds exam tools in PHP and MySQL')+'"></label>'+
    '<label>'+(ar?'المهارات / الأدوات (افصل بفاصلة)':'Stack / tools (comma separated)')+'<input id="devStack" maxlength="300" value="'+esc(v.stack||'')+'" placeholder="PHP, MySQL, JavaScript"></label>'+
    '<label>'+(ar?'الصورة':'Photo')+'<span class="dev-photo-pick"><input id="devAvatar" type="file" accept="image/jpeg,image/png,image/webp" onchange="pickDeveloperPhotoStart('+(id||'null')+',this,\'photo\')"><b>'+(ar?'اختر صورة واقصها':'Choose a photo and crop it')+'</b></span></label>'+
    preview+
    '<label>'+(ar?'بانر الكارت':'Card banner')+'<span class="dev-photo-pick"><input id="devBanner" type="file" accept="image/jpeg,image/png,image/webp" onchange="pickDeveloperPhotoStart('+(id||'null')+',this,\'banner\')"><b>'+(ar?'اختر بانر واقصه':'Choose a banner and crop it')+'</b></span></label>'+
    bannerPreview+
    '<button class="btn primary">'+(ar?'حفظ':'Save developer')+'</button></form>');
}
function closeDeveloperEdit(){
  window.devPhotoDraft=null;window.devBannerDraft=null;
  close();
}
function developerFormDraft(){
  return {title:($('#devTitle')?.value||'').trim(),title2:($('#devTitle2')?.value||'').trim(),name:($('#devName')?.value||'').trim(),linkUrl:($('#devLink')?.value||'').trim(),bio:($('#devBio')?.value||'').trim(),stack:($('#devStack')?.value||'').trim()};
}
async function pickDeveloperPhotoStart(id,input=null,kind='photo'){
  const ar=S.lang==='ar';
  const draft=developerFormDraft();
  const file=input?.files?.[0];
  const existing=kind==='banner'?window.devBannerDraft:window.devPhotoDraft;
  if(!file&&!existing)return;
  if(file&&!String(file.type||'').startsWith('image/')){toast(ar?'اختار صورة':'Choose an image file');return}
  let img=null;
  try{
    if(file)img=await createImageBitmap(file);
    else img=await createImageBitmap(existing);
  }catch(e){toast(ar?'مش قادر أقرا الصورة دي':'Could not read that image');return}
  window.devCrop={img,zoom:1,dx:0,dy:0,id:Number(id)||null,draft,kind};
  openDeveloperCropModal();
}
function developerCropStage(kind){
  return kind==='banner'?{w:300,h:120}:{w:300,h:300};
}
function openDeveloperCropModal(){
  const ar=S.lang==='ar';
  if(!window.devCrop)return;
  const st=window.devCrop,kind=st.kind==='banner'?'banner':'photo',size=developerCropStage(kind);
  const title=kind==='banner'?(ar?'اقص البانر':'Crop the banner'):(ar?'اقص الصورة':'Crop the photo');
  const hint=kind==='banner'
    ?(ar?'اسحب البانر عشان تحركه، والزرار اللي تحت يكبّره.':'Drag the banner to move it and use the slider to zoom.')
    :(ar?'اسحب الصورة عشان تحركها، والزرار اللي تحت يكبّرها. خلي الوش في النص.':'Drag the photo to move it and use the slider to zoom. Keep the face inside the circle.');
  modal('<div class="modalhead"><div><h2>'+title+'</h2><p class="muted" style="margin:4px 0 0">'+hint+'</p></div><button class="close" onclick="cancelDeveloperCrop()">×</button></div>'+
    '<div class="dev-crop-stage '+(kind==='banner'?'is-banner':'is-photo')+'" style="width:'+size.w+'px;height:'+size.h+'px"><canvas id="devCropCanvas" width="'+size.w+'" height="'+size.h+'"></canvas><div class="dev-crop-mask '+(kind==='banner'?'rect':'round')+'"></div></div>'+
    '<input id="devCropZoom" class="dev-crop-zoom" type="range" min="1" max="3" step="0.01" value="'+Number(window.devCrop.zoom||1)+'" oninput="devCropZoom(this.value)">'+
    '<div class="actions-row"><button class="btn ghost" type="button" onclick="cancelDeveloperCrop()">'+(ar?'إلغاء':'Cancel')+'</button><button class="btn primary" type="button" onclick="applyDeveloperCrop()">'+(kind==='banner'?(ar?'استخدم البانر':'Use banner'):(ar?'استخدم الصورة':'Use photo'))+'</button></div>');
  bindDeveloperCrop();
  drawDeveloperCrop();
}
function bindDeveloperCrop(){
  const c=$('#devCropCanvas');if(!c||!window.devCrop)return;
  let dragging=false,lastX=0,lastY=0;
  c.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;c.setPointerCapture?.(e.pointerId);c.classList.add('dragging')});
  c.addEventListener('pointermove',e=>{
    if(!dragging||!window.devCrop)return;
    window.devCrop.dx+=(e.clientX-lastX);window.devCrop.dy+=(e.clientY-lastY);
    lastX=e.clientX;lastY=e.clientY;
    drawDeveloperCrop();
  });
  const stop=e=>{dragging=false;c.classList.remove('dragging');try{c.releasePointerCapture?.(e.pointerId)}catch{}};
  c.addEventListener('pointerup',stop);
  c.addEventListener('pointercancel',stop);
  c.addEventListener('pointerleave',()=>{if(dragging)return});
}
function devCropZoom(value){
  if(!window.devCrop)return;
  window.devCrop.zoom=Math.min(3,Math.max(1,Number(value)||1));
  drawDeveloperCrop();
}
function drawDeveloperCrop(){
  const c=$('#devCropCanvas'),st=window.devCrop;
  if(!c||!st||!st.img)return;
  const W=c.width,H=c.height,img=st.img;
  const base=Math.max(W/img.width,H/img.height);
  const scale=base*st.zoom;
  const w=img.width*scale,h=img.height*scale;
  const maxX=Math.max(0,(w-W)/2),maxY=Math.max(0,(h-H)/2);
  st.dx=Math.max(-maxX,Math.min(maxX,st.dx));
  st.dy=Math.max(-maxY,Math.min(maxY,st.dy));
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,W,H);
  ctx.drawImage(img,W/2+st.dx-w/2,H/2+st.dy-h/2,w,h);
}
function cancelDeveloperCrop(){
  const st=window.devCrop;
  window.devCrop=null;
  if(st)developerEdit(st.id,st.draft);
}
function applyDeveloperCrop(){
  const st=window.devCrop,c=$('#devCropCanvas');
  if(!st||!c)return;
  const kind=st.kind==='banner'?'banner':'photo';
  const outSize=kind==='banner'?{w:1200,h:480}:{w:512,h:512};
  const W=c.width,H=c.height,kx=outSize.w/W,ky=outSize.h/H,img=st.img;
  const out=document.createElement('canvas');out.width=outSize.w;out.height=outSize.h;
  const base=Math.max(W/img.width,H/img.height),scale=base*st.zoom;
  const w=img.width*scale*kx,h=img.height*scale*ky;
  out.getContext('2d',{alpha:false}).drawImage(img,outSize.w/2+st.dx*kx-w/2,outSize.h/2+st.dy*ky-h/2,w,h);
  out.toBlob(blob=>{
    if(!blob){toast('Could not prepare the image');return}
    const file=new File([blob],kind==='banner'?'developer-banner.jpg':'developer.jpg',{type:'image/jpeg'});
    if(kind==='banner')window.devBannerDraft=file;else window.devPhotoDraft=file;
    window.devCrop=null;
    developerEdit(st.id,st.draft);
  },'image/jpeg',0.9);
}
async function saveDeveloper(e,id){
  e.preventDefault();
  const ar=S.lang==='ar';
  try{
    const d=await api(id?'/api/admin/developers/'+id:'/api/admin/developers',{method:id?'PATCH':'POST',body:JSON.stringify({title:$('#devTitle').value.trim(),title2:$('#devTitle2').value.trim(),name:$('#devName').value.trim(),linkUrl:$('#devLink').value.trim(),bio:($('#devBio')?.value||'').trim(),stack:($('#devStack')?.value||'').trim()})});
    const targetId=id||d.id;
    for(const [draft,path,label] of [[window.devPhotoDraft,'avatar','photo'],[window.devBannerDraft,'banner','banner']]){
      if(!draft)continue;
      const fd=new FormData();fd.append('file',draft);
      const response=await fetch(API+'/api/admin/developers/'+targetId+'/'+path,{method:'POST',credentials:'include',body:fd});
      if(!response.ok){let msg='Could not upload the '+label;try{const j=await response.json();msg=j.error||msg}catch{}throw Error(msg)}
    }
    window.devPhotoDraft=null;window.devBannerDraft=null;
    window.devImageVersion=Number(window.devImageVersion||0)+1;
    close();
    toast(ar?'تم الحفظ ✓':'Developer saved ✓');
    adminDevelopers();
  }catch(err){toast(err.message)}
}
async function developerDelete(id){
  const ar=S.lang==='ar';
  if(!await confirmAction(ar?'حذف المطور ده؟':'Delete this developer?'))return;
  try{await api('/api/admin/developers/'+id,{method:'DELETE'});toast(ar?'تم الحذف ✓':'Developer deleted ✓');adminDevelopers()}catch(e){toast(e.message)}
}

/* ===== Report bug ===== */
// Both forms are open to a visitor who is not signed in, but sending needs an
// account, so say it on the page and in the send action instead of failing with
// a 401 nobody sees.
function guestSendNotice(ar){
  if(S.me)return '';
  return '<div class="guest-notice"><span class="guest-notice-ico">!</span><div><b>'+(ar?'سجّل الدخول عشان تبعت':'Sign in to send this')+'</b>'
    +'<small>'+(ar?'الصفحة مفتوحة للكل، لكن الإرسال محتاج حساب.':'The page is open to everyone, but sending needs an account.')+'</small></div>'
    +'<button class="btn primary" type="button" onclick="loginModal()">'+(ar?'تسجيل الدخول':'Sign in')+'</button></div>';
}
function reportBugV(){
  const ar=S.lang==='ar';
  return title(ar?'الإبلاغ عن مشكلة':'Report bug',ar?'قولنا إيه اللي حصل، وارفع صورة أو فيديو لو ده هيساعد.':'Tell us what went wrong. Add a screenshot or a short video if it helps.')+
  '<div class="report-layout"><div class="card report-form-card"><div class="report-intro"><span class="report-icon">⚑</span><div><h2>'+(ar?'إيه المشكلة اللي قابلتك؟':'What went wrong?')+'</h2><p class="muted">'+(ar?'اكتب التفاصيل والخطوات اللي عملتها.':'Describe the problem and the steps you took.')+'</p></div></div>'+guestSendNotice(ar)+
  '<form class="form" id="bugReportForm" onsubmit="submitBugReport(event)"><label>'+(ar?'وصف المشكلة':'Problem description')+'<textarea id="bugReportDescription" rows="8" minlength="10" maxlength="5000" required placeholder="'+(ar?'اشرح المشكلة بالتفصيل، وإيه اللي كنت بتعمله لما ظهرت…':'Explain the issue in detail, including what you clicked and what happened…')+'"></textarea></label>'+
  '<label class="report-file-picker"><span class="report-file-icon">＋</span><span><b>'+(ar?'إرفاق صور أو فيديوهات':'Attach images or videos')+'</b><small class="muted">'+(ar?'اختياري • حتى 5 ملفات • 15 ميجابايت للملف':'Optional • Up to 5 files • 15 MB per file')+'</small></span><input id="bugReportFiles" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime" multiple onchange="showBugFiles()"></label><div id="bugReportFileList" class="report-file-list muted">'+(ar?'لم يتم اختيار ملفات':'No files selected')+'</div>'+
  '<button class="btn primary report-submit" type="submit">'+icon('send')+' '+(ar?'إرسال البلاغ':'Submit report')+'</button></form></div></div>';
}
function showBugFiles(){
  const ar=S.lang==='ar',input=$('#bugReportFiles'),box=$('#bugReportFileList');
  if(!input||!box)return;
  const files=[...(input.files||[])];
  if(files.length>5){input.value='';box.textContent=ar?'اختار 5 ملفات بحد أقصى':'Choose up to 5 files';return}
  if(files.some(f=>f.size>15*1024*1024)){input.value='';box.textContent=ar?'حجم الملف الواحد لازم يكون 15 ميجابايت أو أقل':'Each file must be 15 MB or smaller';return}
  box.innerHTML=files.length?files.map(f=>'<div class="report-file-row"><span>↗</span><span>'+esc(f.name)+'</span><small>'+esc((f.size/1024/1024).toFixed(2))+' MB</small></div>').join(''):(ar?'لم يتم اختيار ملفات':'No files selected');
}
async function submitBugReport(e){
  e.preventDefault();
  const ar=S.lang==='ar';
  const description=$('#bugReportDescription')?.value.trim()||'',files=[...($('#bugReportFiles')?.files||[])];
  if(description.length<10||description.length>5000){toast(ar?'اكتب وصف من 10 إلى 5000 حرف':'Description must be 10–5000 characters');return}
  if(files.length>5||files.some(f=>f.size>15*1024*1024)){toast(ar?'راجع عدد الملفات وحجمها':'Check the number and size of the attachments');return}
  if(!S.me){toast(ar?'سجّل الدخول الأول عشان تبعت البلاغ':'Sign in first to send the report');loginModal();return}
  const fd=new FormData();fd.append('description',description);files.forEach(f=>fd.append('files',f));
  const btn=e.submitter;if(btn){btn.disabled=true;btn.textContent=ar?'جارٍ الإرسال…':'Submitting…'}
  try{
    const response=await fetch(API+'/api/reports',{method:'POST',credentials:'include',body:fd});
    let data={};try{data=await response.json()}catch{}
    if(!response.ok)throw Error(data.error||'Could not send the report');
    toast(ar?'تم إرسال البلاغ ✓':'Report submitted ✓');
    const form=$('#bugReportForm');
    if(form)form.innerHTML='<div class="report-success"><span>✓</span><h2>'+(ar?'وصلنا بلاغك':'Your report has been received')+'</h2><p class="muted">'+(ar?'شكرًا لمساعدتك في تحسين الموقع.':'Thanks for helping us improve the site.')+'</p><button class="btn ghost" type="button" onclick="go(\'results\')">'+(ar?'رجوع':'Back')+'</button></div>';
  }catch(err){toast(err.message||'Could not send the report')}
  finally{if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=icon('send')+' '+(ar?'إرسال البلاغ':'Submit report')}}
}

/* ===== Suggestions: the report form's twin, no attachments ===== */
function suggestionsV(){
  const ar=S.lang==='ar';
  return title(ar?'اقتراحات':'Suggestions',ar?'قولنا فكرة تخلي الموقع أحسن.':'Tell us an idea that would make the site better.')+
  '<div class="report-layout">'+
    '<div class="card report-form-card"><div class="report-intro"><span class="report-icon">＋</span><div><h2>'+(ar?'إيه اللي ممكن نحسنه؟':'What could we improve?')+'</h2><p class="muted">'+(ar?'اكتب اقتراحك بالتفصيل. مفيش رفع صور هنا.':'Describe your idea. There are no attachments here.')+'</p></div></div>'+
      guestSendNotice(ar)+'<form class="form" id="suggestionForm" onsubmit="submitSuggestion(event)"><label>'+(ar?'اقتراحك':'Your suggestion')+'<textarea id="suggestionBody" rows="7" minlength="10" maxlength="5000" required placeholder="'+esc(ar?'اكتب الاقتراح هنا…':'Write your idea here…')+'"></textarea></label>'+
      '<button class="btn primary report-submit" type="submit">'+icon('send')+' '+(ar?'إرسال الاقتراح':'Send suggestion')+'</button></form></div>'+
    (S.me?'<div class="card suggestions-card"><div class="suggestions-head"><span class="suggestions-ico">＋</span><div><h3>'+(ar?'اقتراحاتك':'Your suggestions')+'</h3><p class="muted">'+(ar?'آخر اللي بعتّه من الحساب ده.':'The latest ones you sent from this account.')+'</p></div></div><div id="suggestionsList"><div class="suggestions-empty muted">'+(ar?'بتحميل…':'Loading…')+'</div></div></div>':'')+
  '</div>';
}
function suggestionStateLabel(status,ar){
  const v=String(status||'OPEN').toUpperCase();
  if(v==='DONE')return ar?'تم':'Done';
  if(v==='REVIEWED')return ar?'اتشاف':'Seen';
  return ar?'جديد':'New';
}
async function loadSuggestions(){
  const box=$('#suggestionsList');
  if(!box)return;
  const ar=S.lang==='ar';
  try{
    const d=await api('/api/suggestions/mine');
    const rows=d.suggestions||[];
    if(!rows.length){
      box.innerHTML='<div class="suggestions-empty"><b>'+(ar?'مفيش اقتراحات لسه':'No suggestions yet')+'</b><span class="muted">'+(ar?'أول اقتراح ليك هيظهر هنا.':'Your first one will show up here.')+'</span></div>';
      return;
    }
    box.innerHTML=rows.map(r=>'<article class="suggestion-row"><p dir="auto">'+esc(r.body)+'</p><div class="suggestion-meta">'
      +'<span class="suggestion-state '+String(r.status||'OPEN').toLowerCase()+'">'+suggestionStateLabel(r.status,ar)+'</span>'
      +'<small class="muted">'+esc(adminDate(r.created_at))+'</small></div></article>').join('');
  }catch(e){
    box.innerHTML='<div class="suggestions-empty muted">'+esc(e.message||(ar?'مش عرفنا نجيب اقتراحاتك':'Could not load your suggestions'))+'</div>';
  }
}
async function submitSuggestion(e){
  e.preventDefault();
  const ar=S.lang==='ar';
  const body=String($('#suggestionBody')?.value||'').trim();
  if(body.length<10||body.length>5000){toast(ar?'اكتب اقتراح من 10 إلى 5000 حرف':'Suggestion must be 10–5000 characters');return}
  if(!S.me){toast(ar?'سجّل الدخول الأول عشان تبعت الاقتراح':'Sign in first to send the suggestion');loginModal();return}
  const btn=e.submitter;const label=btn?btn.innerHTML:'';
  if(btn){btn.disabled=true;btn.textContent=ar?'جارٍ الإرسال…':'Sending…'}
  try{
    await api('/api/suggestions',{method:'POST',body:JSON.stringify({body})});
    toast(ar?'تم إرسال الاقتراح ✓':'Suggestion sent ✓');
    const form=$('#suggestionForm');
    if(form)form.innerHTML='<div class="report-success"><span>✓</span><h2>'+(ar?'وصلنا اقتراحك':'Your suggestion is in')+'</h2><p class="muted">'+(ar?'شكرًا، هنبص عليه.':'Thanks, we will look at it.')+'</p><button class="btn ghost" type="button" onclick="go(\'home\')">'+(ar?'رجوع':'Back')+'</button></div>';
    loadSuggestions();
  }catch(err){toast(err.message||(ar?'مش عرفنا نبعت الاقتراح':'Could not send the suggestion'))}
  finally{if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=label}}
}

function copyExamCode(code){
  const link=location.origin+'/e/'+String(code||'').toUpperCase();
  const done=()=>toast('Link copied: '+link);
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(link).then(done).catch(()=>prompt('Copy this link',link));
  else prompt('Copy this link',link);
}

function openExamSubmissions(id){ submissions(id); }

// The examiner's QR: the same /e/<code> address the Copy link button copies, as
// a code a student can scan off a screen or a printed sheet. The picture comes
// from /api/public/exams/:code/qr.svg, which the server draws with the qrcode
// package it already depends on, so the phone only loads an image.
function examQrModal(code){
  const ar=S.lang==='ar',c=String(code||'').toUpperCase();
  const exam=(S.exams||[]).find(x=>String(x.code||'').toUpperCase()===c)||{};
  const src=API+'/api/public/exams/'+encodeURIComponent(c)+'/qr.svg';
  modal('<div class="exam-qr-sheet">'
   +'<div class="modalhead"><div><span class="eyebrow">'+(ar?'امسح وادخل الامتحان':'SCAN TO JOIN')+'</span><h2>'+(ar?'كود QR للامتحان':'Exam QR code')+'</h2></div><button class="close" onclick="b4Close()">×</button></div>'
   +'<div class="exam-qr">'
   +'<div class="exam-qr-panel"><img class="exam-qr-img" src="'+src+'" alt="QR '+esc(c)+'" width="240" height="240"></div>'
   +'<div class="exam-qr-meta"><b>'+esc(exam.title||'')+'</b><span class="exam-qr-code" dir="ltr">'+esc(c)+'</span>'
   +'<p class="muted">'+(ar?'الطالب يفتح كاميرا الموبايل ويصوّر الكود، هيوصله صفحة الامتحان على طول، يكتب اسمه ويبدأ.':'The student points the phone camera at the code. It opens the exam page, they write their name and start.')+'</p></div>'
   +'</div>'
   +'<div class="actions-row"><button class="btn primary" onclick="copyExamCode(\''+esc(c)+'\')">'+(ar?'انسخ اللينك':'Copy link')+'</button></div>'
   +'</div>');
}

async function beginTakerExam(event,examId){
  if(event)event.preventDefault();
  const name=String($('#takerName')?.value||'').trim();
  if(name.length<2)return toast('Type your name');
  S.takerName=name;
  await startExam(examId,name);
}

/* ===== The 4-digit code screen ===== */
// One dark card for both places a code is typed (signup and password reset):
// the heading, the number it went to with only the last four digits showing,
// four boxes that take one digit each, and the resend line under them. When the
// code is accepted the four boxes resolve into one green cell with a check.
// window.OTP_ACCENT picks the glow: 'purple' (the site accent, shipped) or 'blue' (the reference).
window.OTP_ACCENT=window.OTP_ACCENT||'purple';
function otpMask(phone){
  const digits=String(phone||'').replace(/[^0-9]/g,'');
  if(digits.length<7)return String(phone||'');
  const hidden=Math.max(2,Math.min(6,digits.length-8));
  return '+'+digits.slice(0,4)+'\u2022'.repeat(hidden)+digits.slice(-4);
}
// The code panel is the card itself: strip the shared modal shell down to a
// bare, invisible wrapper for this one screen. Inline so it cannot be beaten by
// the theme rules that paint every other modal.
function otpBareShell(){
  const m=$('#modal .modal');
  if(!m)return;
  m.classList.add('modal-otp');
  const set=(k,v)=>m.style.setProperty(k,v,'important');
  set('background','transparent');
  set('padding','0');
  set('border','0');
  set('box-shadow','none');
  set('overflow','visible');
  set('width','min(430px,calc(100vw - 26px))');
  set('max-width','430px');
  set('backdrop-filter','none');
  set('-webkit-backdrop-filter','none');
}
function otpPanel(o){
  const ar=S.lang==='ar',prefix=o.prefix,verified=!!o.verified;
  // The code can go out on WhatsApp or by email, and the panel has to say which
  // one it actually used.
  const byMail=o.channel==='email';
  let boxes='';
  for(let i=0;i<4;i++){
    boxes+='<label class="otp-cell" style="--i:'+i+'"><input id="'+prefix+i+'" class="otp-box" inputmode="numeric" autocomplete="one-time-code" maxlength="1" pattern="[0-9]" aria-label="'+(ar?'رقم ':'Digit ')+(i+1)+'"'
      +' oninput="otpInput(this,'+i+',\''+prefix+'\')" onkeydown="otpKey(event,'+i+',\''+prefix+'\')"></label>';
  }
  return '<div class="otp-panel'+(window.OTP_ACCENT==='purple'?' is-purple':'')+(verified?' is-verified':'')+'" data-otp-panel="'+prefix+'">'
    +'<h2 class="otp-title">'+(verified?(ar?'تم التحقق':'Verified'):(ar?'اكتب الكود':'Enter your code'))+'</h2>'
    +'<p class="otp-sub">'+(verified?(ar?'بنجهز جلستك…':'Setting up your session...')
      :(byMail
        ?(ar?'بعتنا كود من 4 أرقام على إيميلك ':'We emailed a 4-digit code to ')+'<b dir="ltr">'+esc(o.email||'')+'</b>'
        :(ar?'بعتنا كود من 4 أرقام على ':'We texted a 4-digit code to ')+'<b dir="ltr">'+esc(otpMask(o.phone))+'</b>'))+'</p>'
    +'<div class="otp-stage"><div class="otp" dir="ltr">'+boxes+'</div>'
    +'<div class="otp-seal" aria-hidden="true">'
    +'<svg class="otp-ring" viewBox="0 0 100 100"><rect x="3" y="3" width="94" height="94" rx="26" pathLength="1"/></svg>'
    +'<svg class="otp-spark" viewBox="0 0 100 100"><rect x="3" y="3" width="94" height="94" rx="26" pathLength="1"/></svg>'
    +'<span class="otp-check">'+icon('check')+'</span>'
    +'</div></div>'
    +'<div class="otp-msg" id="'+prefix+'Msg" role="status" aria-live="polite"></div>'
    +(verified?'':'<p class="otp-resend">'+(ar?'ماجالكش كود؟ ':'Didn\'t get a code? ')+'<button type="button" class="otp-link" onclick="'+o.resend+'">'+(ar?'ابعت تاني':'Resend')+'</button></p>')
    +(verified?'':(o.extra||''))
    +'</div>';
}
// A digit lands: the box springs up from small and a bloom flares under it.
function otpLand(el){
  const cell=el&&el.closest('.otp-cell');
  if(!cell)return;
  cell.classList.remove('land');void cell.offsetWidth;cell.classList.add('land');
  el.classList.remove('land');void el.offsetWidth;el.classList.add('land');
  setTimeout(()=>{cell.classList.remove('land');el.classList.remove('land')},700);
}
// The gather: the four boxes travel to the middle of the row and rotate around a
// pivot three heights below themselves, so one rotation both closes the gap and
// swings them into a hand of cards. Staggered 45ms, 560ms each.
function otpGather(prefix){
  const panel=document.querySelector('[data-otp-panel="'+prefix+'"]');
  const row=panel&&panel.querySelector('.otp');
  if(!row||row.dataset.gathered==='1')return;
  const cells=[...row.querySelectorAll('.otp-cell')];
  if(cells.length!==4)return;
  const rr=row.getBoundingClientRect();
  const cx=rr.left+rr.width/2;
  const rot=[-17,-6,6,17];
  cells.forEach((cell,i)=>{
    const r=cell.getBoundingClientRect();
    cell.style.setProperty('--dx',Math.round(cx-(r.left+r.width/2))+'px');
    cell.style.setProperty('--rot',rot[i]+'deg');
    cell.style.setProperty('--d',(i*45)+'ms');
    cell.classList.add('gather');
  });
  row.dataset.gathered='1';
  panel.classList.add('is-sealing');
  const title=panel.querySelector('.otp-title'),sub=panel.querySelector('.otp-sub');
  const ar=S.lang==='ar';
  if(title){title.dataset.idle=title.textContent;title.textContent=ar?'بنتحقق من الكود':'Checking your code';title.classList.add('swap')}
  if(sub){sub.dataset.idle=sub.innerHTML;sub.innerHTML=ar?'لحظة واحدة — بنأكد الكود.':'One moment \u2014 we\u2019re confirming it.';sub.classList.add('swap')}
}
// A refused code puts the row back the way it was.
function otpUngather(prefix){
  const panel=document.querySelector('[data-otp-panel="'+prefix+'"]');
  const row=panel&&panel.querySelector('.otp');
  if(!panel||!row)return;
  [...row.querySelectorAll('.otp-cell')].forEach(cell=>{
    cell.classList.remove('gather');
    cell.style.removeProperty('--dx');cell.style.removeProperty('--rot');cell.style.removeProperty('--d');
  });
  row.dataset.gathered='';
  panel.classList.remove('is-sealing');
  const title=panel.querySelector('.otp-title'),sub=panel.querySelector('.otp-sub');
  if(title&&title.dataset.idle){title.textContent=title.dataset.idle;title.classList.remove('swap')}
  if(sub&&sub.dataset.idle){sub.innerHTML=sub.dataset.idle;sub.classList.remove('swap')}
}
function otpValue(prefix){
  let v='';
  for(let i=0;i<4;i++)v+=($('#'+prefix+i)?.value||'');
  return v.replace(/[^0-9]/g,'');
}
function otpFill(prefix,code){
  const digits=String(code||'').replace(/[^0-9]/g,'');
  for(let i=0;i<4;i++){
    const el=$('#'+prefix+i);
    if(el){el.value=digits[i]||'';el.classList.toggle('filled',Boolean(el.value));el.closest('.otp-cell')?.classList.toggle('filled',Boolean(el.value))}
  }
  if(digits.length<4)otpUngather(prefix);
  otpClearError(prefix);
  otpAutoSubmit(prefix);
}
function otpInput(el,i,prefix){
  const typed=(el.value||'').replace(/[^0-9]/g,'');
  // A code can arrive as one value change rather than a paste event: several
  // Android keyboards insert the clipboard this way. Spread it over the boxes
  // instead of keeping the first digit and dropping the rest.
  if(typed.length>1){otpFill(prefix,typed.slice(0,4));return}
  el.value=typed.slice(0,1);
  el.classList.toggle('filled',Boolean(el.value));
  el.closest('.otp-cell')?.classList.toggle('filled',Boolean(el.value));
  otpClearError(prefix);
  if(el.value)otpLand(el);
  if(el.value&&i<3)$('#'+prefix+(i+1))?.focus();
  const code=otpValue(prefix);
  if(code.length===4){$('#'+prefix+3)?.blur();otpAutoSubmit(prefix,code)}
}
// The fourth digit sends the code by itself: the screen has no submit button,
// exactly like the reference. The existing form handler still does the work.
function otpAutoSubmit(prefix,known){
  const value=known||otpValue(prefix);
  if(value.length!==4)return;
  otpGather(prefix);
  const form=document.querySelector('[data-otp-panel="'+prefix+'"]')?.closest('form');
  if(!form||form.dataset.otpBusy==='1')return;
  if(form.requestSubmit)form.requestSubmit();
  else form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
}
function otpBusy(prefix,on){
  const form=document.querySelector('[data-otp-panel="'+prefix+'"]')?.closest('form');
  if(form)form.dataset.otpBusy=on?'1':'';
  const panel=document.querySelector('[data-otp-panel="'+prefix+'"]');
  if(panel)panel.classList.toggle('is-busy',!!on);
}
// A code the server refused: red ring, a shake, and empty boxes so the next
// digit starts a fresh code instead of editing a rejected one.
function otpReject(prefix,message){
  otpUngather(prefix);
  otpFill(prefix,'');
  otpSetError(prefix,message||(S.lang==='ar'?'الكود ده مش صح':'That code is not correct'));
  const stage=document.querySelector('[data-otp-panel="'+prefix+'"] .otp-stage');
  if(stage){stage.classList.remove('shake');void stage.offsetWidth;stage.classList.add('shake')}
  setTimeout(()=>$('#'+prefix+'0')?.focus(),80);
}
function otpSetError(prefix,message){
  const wrap=$('#'+prefix+'0')?.closest('.otp');
  if(wrap)wrap.classList.add('error');
  const msg=$('#'+prefix+'Msg');
  if(msg){msg.textContent=message||'';msg.classList.toggle('show',Boolean(message))}
}
function otpClearError(prefix){
  const wrap=$('#'+prefix+'0')?.closest('.otp');
  if(wrap&&wrap.classList.contains('error'))wrap.classList.remove('error');
  const msg=$('#'+prefix+'Msg');
  if(msg&&msg.classList.contains('show')){msg.textContent='';msg.classList.remove('show')}
}
function otpKey(e,i,prefix){
  const el=$('#'+prefix+i);
  if(e.key==='Backspace'){
    // Stepping back used to leave the caret in a box that still held a digit.
    // A one-character box is then full, so the next key typed went nowhere and
    // the box had to be tapped first. Clear the box the caret lands in instead.
    const caretAtStart=el&&el.selectionStart===0&&el.selectionEnd===0;
    if(i>0&&(!el||!el.value||caretAtStart)){
      e.preventDefault();
      const prev=$('#'+prefix+(i-1));
      if(prev){
        prev.value='';
        prev.classList.remove('filled');
        prev.closest('.otp-cell')?.classList.remove('filled');
        otpClearError(prefix);
        otpUngather(prefix);
        prev.focus();
      }
    }
    return;
  }
  if(e.key==='ArrowLeft'&&i>0)$('#'+prefix+(i-1))?.focus();
  else if(e.key==='ArrowRight'&&i<3)$('#'+prefix+(i+1))?.focus();
  // A digit typed into a box that already holds one replaces it, so a tap into a
  // filled box does not swallow the key either.
  else if(/^[0-9]$/.test(e.key)&&el&&el.value){
    el.value='';
    el.classList.remove('filled');
    el.closest('.otp-cell')?.classList.remove('filled');
    otpClearError(prefix);
    otpUngather(prefix);
  }
}
// Paste lands wherever the cursor is: on a box, on the panel around it, or with
// nothing focused inside the form. All three go through here.
function otpPrefixOf(node){
  const panel=node&&node.closest?node.closest('[data-otp-panel]'):null;
  return panel?(panel.dataset.otpPanel||''):'';
}
function otpPasteText(prefix,text){
  const digits=String(text||'').replace(/[^0-9]/g,'').slice(0,4);
  if(!prefix||!digits)return false;
  otpFill(prefix,digits);
  // Land on the last box the code filled, so a code shorter than four digits
  // still has the next empty box in reach for typing.
  const last=Math.min(digits.length,4)-1;
  const nextEmpty=digits.length<4?digits.length:last;
  $('#'+prefix+nextEmpty)?.focus();
  return true;
}
function otpPasteAny(e){
  const prefix=otpPrefixOf(e.target);
  if(!prefix)return;
  const text=(e.clipboardData||window.clipboardData)?.getData('text')||'';
  if(otpPasteText(prefix,text))e.preventDefault();
}
function otpBeforeInput(e){
  if(e.inputType!=='insertFromPaste'&&e.inputType!=='insertReplacementText')return;
  const prefix=otpPrefixOf(e.target);
  if(!prefix||e.data==null)return;
  if(otpPasteText(prefix,e.data))e.preventDefault();
}
document.addEventListener('paste',otpPasteAny,true);
document.addEventListener('beforeinput',otpBeforeInput,true);
// Kept for anything that still calls it directly.
function otpPaste(e,prefix){
  const text=(e.clipboardData||window.clipboardData)?.getData('text')||'';
  if(otpPasteText(prefix,text))e.preventDefault();
}
async function copyCode(code){
  const value=String(code||'');
  if(!value){toast('No code to copy yet');return}
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(value)}
    else{
      const t=document.createElement('textarea');t.value=value;t.style.position='fixed';t.style.opacity='0';
      document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();
    }
    toast('Code copied');
  }catch{toast('Could not copy. Select the code and copy it.')}
}


// Phone entry: a country picker plus the local number, combined into E.164.
function flagOf(iso){
  return String(iso||'').toUpperCase().replace(/[^A-Z]/g,'').split('').map(ch=>String.fromCodePoint(127397+ch.charCodeAt(0))).join('');
}
function dialOf(iso){
  const row=COUNTRIES.find(c=>c[0]===iso);
  return row?row[1]:'+20';
}
function flagSrc(iso){
  return '/assets/flags/'+String(iso||'').toLowerCase().replace(/[^a-z]/g,'')+'.svg';
}
function flagImg(iso){
  const code=String(iso||'').toUpperCase().replace(/[^A-Z]/g,'');
  if(!code)return '';
  return '<img class="flag" src="'+flagSrc(code)+'" alt="" aria-hidden="true" loading="lazy" onerror="this.style.visibility=\'hidden\'">';
}
function countryOptions(selected){
  const iso=selected||'EG';
  const ar=S.lang==='ar';
  return COUNTRIES.map(c=>'<option value="'+c[0]+'" data-iso="'+c[0].toLowerCase()+'" data-ar="'+esc(c[3]||'')+'" data-en="'+esc(c[2])+'" data-dial="'+esc(c[1])+'"'+(c[0]===iso?' selected':'')+'>'+esc(ar?(c[3]||c[2]):c[2])+' '+c[1]+'</option>').join('');
}
// Country names people actually type are Arabic, so the picker shows them and the search matches both scripts.
const COUNTRY_ALIASES={US:'أمريكا امريكا',GB:'بريطانيا انجلترا بريطانية'};
function normCountrySearch(value){
  return String(value||'').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا')
    .replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-0x0660))
    .replace(/[\u06f0-\u06f9]/g,d=>String(d.charCodeAt(0)-0x06f0))
    .trim();
}
function countrySearchText(o){
  const d=(o&&o.dataset)||{};
  return normCountrySearch([d.ar,d.en,d.dial,d.iso,COUNTRY_ALIASES[d.iso]||'',o.textContent].join(' '));
}
function countryNamesHTML(o,mode){
  const d=(o&&o.dataset)||{};
  const parts=[];
  if(d.ar)parts.push('<span dir="rtl">'+esc(d.ar)+'</span>');
  if(mode!=='trigger'&&d.en)parts.push('<span dir="ltr">'+esc(d.en)+'</span>');
  if(d.dial)parts.push('<span dir="ltr" class="cc-dial">'+esc(d.dial)+'</span>');
  return '<span class="cc-name">'+parts.join('')+'</span>';
}
function phoneRow(prefix,iso){
  return '<div class="phone-row" style="display:flex;gap:8px;align-items:stretch;width:100%">'
    +'<select id="'+prefix+'Country" aria-label="Country code" style="flex:0 0 190px;width:190px;max-width:190px;min-height:50px;background:var(--s2);color:var(--t);border:1px solid var(--line);border-radius:14px;padding:0 10px;font-size:13px;outline:0">'+countryOptions(iso)+'</select>'
    +'<input id="'+prefix+'Number" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="100 000 0000" style="flex:1 1 0%;width:100%;min-width:120px"></div>';
}
function phoneFromRow(prefix){
  const sel=$('#'+prefix+'Country');
  const num=$('#'+prefix+'Number');
  const dial=dialOf(sel?sel.value:'EG').replace('+','');
  let digits=String(num?num.value:'').replace(/[^0-9]/g,'');
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.startsWith(dial))return '+'+digits;
  digits=digits.replace(/^0+/,'');
  return digits?'+'+dial+digits:'';
}
// A single login field can hold a username, an email or a number. A number typed
// without a country code is read as an Egyptian one (+20), which is what the site assumes.
function e164OrRaw(value){
  const raw=String(value||'').trim();
  if(!raw)return '';
  if(!/^[0-9+\s()\-]+$/.test(raw))return raw;
  const dial='20';
  let digits=raw.replace(/[^0-9]/g,'');
  if(raw.startsWith('+'))return digits?'+'+digits:'';
  if(digits.startsWith('00'))return digits.length>2?'+'+digits.slice(2):'';
  if(digits.startsWith(dial)&&digits.length>=11)return '+'+digits;
  digits=digits.replace(/^0+/,'');
  return digits?'+'+dial+digits:'';
}
// A login field can be a username, an email or a number; only the number gets a country code.
function identifierFrom(prefix){
  const raw=$('#'+prefix+'Number')?$('#'+prefix+'Number').value.trim():'';
  const sel=$('#'+prefix+'Country');
  if(!raw)return '';
  if(/^[0-9+\s()\-]+$/.test(raw)){
    const dial=dialOf(sel?sel.value:'EG').replace('+','');
    let digits=raw.replace(/[^0-9]/g,'');
    if(digits.startsWith('00'))digits=digits.slice(2);
    if(raw.trim().startsWith('+'))return '+'+digits;
    if(digits.startsWith(dial))return '+'+digits;
    return '+'+dial+digits.replace(/^0+/,'');
  }
  return raw;
}

function signupModal(fromLogin){
  window.b4SignupReturnToLogin=!!fromLogin;
  window.b4Signup={step:1,phone:'',code:'',devCode:''};
  signupStep();
}
// One reason per field, in the field's own words, under the field itself.
const USERNAME_MIN=3, USERNAME_MAX=32;
function usernameProblemText(value){
  const ar=S.lang==='ar';
  const v=String(value||'');
  if(!v.trim())return ar?'اكتب اسم المستخدم':'Enter a username';
  if(/\s/.test(v))return ar?'اسم المستخدم مينفعش يكون فيه مسافة':'A username cannot contain spaces';
  if(v.length<USERNAME_MIN)return ar?'قصير أوي: لازم '+USERNAME_MIN+' حروف على الأقل':'Too short: at least '+USERNAME_MIN+' characters';
  if(v.length>USERNAME_MAX)return ar?'طويل أوي: الحد الأقصى '+USERNAME_MAX+' حرف':'Too long: the limit is '+USERNAME_MAX+' characters';
  if(/[^A-Za-z0-9_-]/.test(v))return ar?'المسموح حروف إنجليزي وأرقام و _ و - بس':'Only English letters, digits, underscore and hyphen are allowed';
  return '';
}
function passwordProblemText(value){
  const ar=S.lang==='ar';
  const v=String(value||'');
  if(!v)return ar?'اكتب كلمة السر':'Enter a password';
  if(v.length<8)return ar?'قصيرة أوي: لازم 8 حروف على الأقل':'Too short: at least 8 characters';
  if(v.length>200)return ar?'طويلة أوي':'That password is too long';
  return '';
}
function confirmProblemText(value,first){
  const ar=S.lang==='ar';
  const v=String(value||'');
  if(!v)return ar?'أكد كلمة السر':'Confirm the password';
  if(v!==String(first||''))return ar?'كلمتا السر مش زي بعض':'The two passwords do not match';
  return '';
}
function setFieldError(id,msg){
  const el=document.getElementById(id);
  if(!el)return;
  el.textContent=msg||'';
  el.classList.toggle('on',!!msg);
}
function signupFieldCheck(which){
  if(which==='username')setFieldError('signupUsernameErr',usernameProblemText($('#signupUsername')?.value||''));
  if(which==='password'){
    setFieldError('signupPasswordErr',passwordProblemText($('#signupPassword')?.value||''));
    if($('#signupPassword2')?.value)setFieldError('signupPassword2Err',confirmProblemText($('#signupPassword2').value,$('#signupPassword').value));
  }
  if(which==='confirm')setFieldError('signupPassword2Err',confirmProblemText($('#signupPassword2')?.value||'',$('#signupPassword')?.value||''));
}
function signupFieldsOk(){
  signupFieldCheck('username');signupFieldCheck('password');signupFieldCheck('confirm');
  for(const id of ['signupUsernameErr','signupPasswordErr','signupPassword2Err']){
    const el=document.getElementById(id);
    if(el&&el.classList.contains('on')){
      const input=el.parentElement.querySelector('input');
      input?.focus();
      return false;
    }
  }
  return true;
}
function devCodeFor(st){
  // The server only sends a code in a local stub run, and even then the block
  // that shows it must not exist on the public site.
  const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  return local&&st&&st.devCode?st.devCode:'';
}
// Holds the Google profile the server kept for this browser, if any. Only the
// sign-up form reads it, and only to fill fields in.
function googleSignupPending(){
  const g=window.b4GooglePending;
  return g&&g.email?g:null;
}
function startGoogleSignup(){
  api('/api/auth/google/pending').then(d=>{
    window.b4GooglePending=d&&d.pending?{email:d.email||'',name:d.name||'',emailVerified:Boolean(d.emailVerified)}:null;
  }).catch(()=>{window.b4GooglePending=null}).then(()=>{
    window.b4Signup={step:1,phone:'',code:''};
    signupStep();
  });
}
function useAnotherGoogle(){
  window.b4GooglePending=null;
  window.b4Signup=null;
  location.href='/api/auth/google/start?flow=login';
}
function googleSignupNote(compact){
  const gp=googleSignupPending();
  if(!gp)return '';
  const ar=S.lang==='ar';
  const line=compact
    ?(ar?'الإيميل ده جاي من جوجل ومتأكد منه':'That address comes from Google and is already verified')
    :(ar?'هننشئ حساب ونربطه بحساب جوجل ده':'We will create the account and link it to this Google account');
  return '<div class="google-signup-note">'
    +'<span class="gs-mark" aria-hidden="true">G</span>'
    +'<div class="gs-text"><b dir="ltr">'+esc(gp.email)+'</b><small>'+line+'</small></div>'
    +(compact?'':'<button type="button" class="otp-link gs-switch" onclick="useAnotherGoogle()">'+(ar?'حساب تاني':'Use another account')+'</button>')
    +'</div>';
}

function signupStep(){
  const st=window.b4Signup||(window.b4Signup={step:1,phone:'',code:''});
  const head='<div class="modalhead"><h2>'+(st.step===1?'Create account':st.step===2?'Enter the code':'Your account')+'</h2><button class="close" onclick="b4Close()">×</button></div>';
  if(st.step===1){
    modal(head+googleSignupNote(false)+'<form class="form" onsubmit="signupSendCode(event)">'
      +'<p class="muted">We send a 4-digit code to your WhatsApp number to verify it. Your account is created after the code.</p>'
      +'<label>WhatsApp number'+phoneRow('signup',st.country||'EG')+'</label>'
      +'<button class="btn primary">Send code</button></form>'
      +'<button class="btn ghost" onclick="loginModal()">I already have an account</button>');
    return;
  }
  if(st.step===2){
    const ar=S.lang==='ar';
    modal('<div class="otp-shell"><button class="close otp-close" onclick="b4Close()">×</button>'
      +'<form class="otp-form" onsubmit="signupCheckCode(event)">'
      +otpPanel({prefix:'su',phone:st.phone,verified:st.verified,resend:'signupSendCode(event,true)',
        extra:(devCodeFor(st)?'<div class="code-hint"><span>Dev code: <b dir="ltr">'+esc(devCodeFor(st))+'</b></span><button class="otp-link" type="button" onclick="copyCode(\''+esc(devCodeFor(st))+'\')">Copy</button></div>':'')
          +'<div class="otp-under"><button type="button" class="otp-link otp-link-quiet" onclick="b4Signup.verified=false;b4Signup.step=1;signupStep()">'+(ar?'غيّر الرقم':'Change number')+'</button></div>'})
      +'<button type="submit" class="otp-submit-sr" tabindex="-1" aria-hidden="true">'+(ar?'تحقق':'Verify')+'</button>'
      +'</form></div>');
    // The panel is the card, so the modal shell drops its own box for this one.
    otpBareShell();
    setTimeout(()=>{if(!st.verified)$('#su0')?.focus()},90);
    return;
  }
  const gp=googleSignupPending();
  modal(head+googleSignupNote(true)+'<form class="form" novalidate onsubmit="signupVerify(event)">'
    +'<p class="muted">Number verified: <b dir="ltr">'+esc(st.phone)+'</b></p>'
    +'<label>Username<input id="signupUsername" placeholder="letters, digits, _ or -" autocomplete="username" autocapitalize="none" spellcheck="false" oninput="signupFieldCheck(\'username\')"><small class="field-error" id="signupUsernameErr" role="alert"></small></label>'
    +'<label>Password<input id="signupPassword" type="password" autocomplete="new-password" oninput="signupFieldCheck(\'password\')"><small class="field-error" id="signupPasswordErr" role="alert"></small></label>'
    +'<label>Confirm password<input id="signupPassword2" type="password" autocomplete="new-password" oninput="signupFieldCheck(\'confirm\')"><small class="field-error" id="signupPassword2Err" role="alert"></small></label>'
    +'<label>Name (optional)<input id="signupName" autocomplete="name"></label>'
    +'<label>'+(gp?(S.lang==='ar'?'الإيميل (من جوجل)':'Email (from Google)'):'Email (optional)')+'<input id="signupEmail" type="email" autocomplete="email"></label>'
    +'<button class="btn primary">Create account</button></form>');
  if(gp){
    // The Google address is the one being proved, so it is filled in and fixed.
    const emailField=$('#signupEmail'),nameField=$('#signupName');
    if(emailField&&gp.email){emailField.value=gp.email;emailField.readOnly=true;emailField.setAttribute('aria-readonly','true')}
    if(nameField&&gp.name&&!nameField.value)nameField.value=gp.name;
  }
}
async function signupSendCode(e,again){
  if(e&&e.preventDefault)e.preventDefault();
  const st=window.b4Signup||(window.b4Signup={step:1});
  const phone=$('#signupNumber')?phoneFromRow('signup'):(st.phone||'');
  if($('#signupCountry'))st.country=$('#signupCountry').value;
  if(!phone||phone.replace(/[^0-9]/g,'').length<8){toast('Enter your WhatsApp number');return}
  try{
    const d=await api('/api/auth/signup/start',{method:'POST',body:JSON.stringify({phone})});
    st.phone=phone; st.step=2; st.devCode=d.devCode||''; st.code='';
    signupStep();
    if(again)toast('New code sent');
  }catch(x){toast(x.message)}
}
async function signupCheckCode(e){
  if(e&&e.preventDefault)e.preventDefault();
  const st=window.b4Signup||{};
  const code=otpValue('su');
  if(code.length!==4){otpSetError('su',S.lang==='ar'?'اكتب الأربع أرقام':'Enter the 4-digit code');return}
  if(st.busy)return;
  st.busy=true; otpBusy('su',true);
  try{
    await api('/api/auth/signup/check-code',{method:'POST',body:JSON.stringify({phone:st.phone,code})});
    otpClearError('su');
    st.code=code; st.busy=false; st.verified=true;
    signupStep();
    // Hold the accepted state for a moment, then the account step takes over.
    setTimeout(()=>{if(window.b4Signup!==st||!st.verified)return; st.verified=false; st.step=3; signupStep()},1250);
  }catch(x){
    st.busy=false; otpBusy('su',false);
    otpReject('su',x.message);
  }
}
async function signupVerify(e){
  e.preventDefault();
  const st=window.b4Signup||{};
  if(!signupFieldsOk())return;
  const password=$('#signupPassword').value;
  try{
    await api('/api/auth/signup/verify',{method:'POST',body:JSON.stringify({
      phone:st.phone,code:st.code,username:$('#signupUsername').value.trim(),
      password,displayName:$('#signupName').value.trim(),email:$('#signupEmail').value.trim(),
      googleLink:Boolean(googleSignupPending())
    })});
    window.b4Signup=null; window.b4GooglePending=null; close(); await loadMe(); toast('Account created ✓'); go('exams');
  }catch(x){
    const ar=S.lang==='ar';
    if(x.status===409&&/taken/i.test(String(x.message||''))){
      setFieldError('signupUsernameErr',ar?'الاسم ده متاخد، جرّب اسم تاني أو سجّل دخول':'That name is taken. Try another one, or sign in instead');
      $('#signupUsername')?.focus();
      return;
    }
    toast(x.message);
  }
}

/* Password reset is three steps: who you are, the code, the new password. */
function resetState(){
  if(!window.b4Reset||typeof window.b4Reset!=='object')window.b4Reset={step:1,login:'',phoneHint:'',devCode:''};
  return window.b4Reset;
}
function resetV(){
  const st=resetState();
  const step=Number(st.step)||1;
  const bar='<div class="reset-steps" aria-hidden="true">'+[1,2,3].map(n=>'<span class="reset-step'+(n===step?' on':'')+(n<step?' done':'')+'">'+(n<step?'✓':n)+'</span>').join('')+'</div>';
  const sub=step===1?'Step 1 of 3 · Enter your phone, username or email.'
    :step===2?(st.channel==='email'
      ?'Step 2 of 3 · Enter the 4-digit code we emailed you.'
      :'Step 2 of 3 · Enter the 4-digit code we sent on WhatsApp.')
    :'Step 3 of 3 · Choose a new password.';
  let body='';
  if(step===1){
    const ar=S.lang==='ar';
    const channels=Array.isArray(st.channels)?st.channels:[];
    body='<form class="form" onsubmit="resetLookup(event)">'
      +'<label>'+(ar?'الموبايل أو اسم المستخدم أو الإيميل':'Phone, username or email')+'<input id="resetNumber" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" value="'+esc(st.login||'')+'"></label>'
      +'<div class="otp-msg" id="rsLookupMsg" role="status" aria-live="polite"></div>'
      +(channels.length>1
        ?'<div class="reset-channel"><p class="muted">'+(ar?'نبعت الكود فين؟':'Where should we send the code?')+'</p>'
          +(channels.includes('email')?'<button class="btn ghost reset-channel-btn" type="button" onclick="resetSend(\'email\')"><span class="reset-channel-ico">✉</span><span><b>'+(ar?'إيميل':'Email')+'</b><small dir="ltr">'+esc(st.emailHint||'')+'</small></span></button>':'')
          +(channels.includes('whatsapp')?'<button class="btn ghost reset-channel-btn" type="button" onclick="resetSend(\'whatsapp\')"><span class="reset-channel-ico">✆</span><span><b>'+(ar?'واتساب':'WhatsApp')+'</b><small dir="ltr">'+esc(st.phoneHint||'')+'</small></span></button>':'')
          +'</div>'
        :'<button class="btn primary">'+(ar?'التالي ←':'Next →')+'</button>')
      +'<button class="btn ghost" type="button" onclick="go(\'home\');loginModal()">'+(ar?'رجوع لتسجيل الدخول':'Back to sign in')+'</button>'
      +'</form>';
  }else if(step===2){
    const ar=S.lang==='ar';
    body='<form class="otp-form" onsubmit="resetCheckCode(event)">'
      +otpPanel({prefix:'rs',phone:st.phoneHint,email:st.emailHint,channel:st.channel,verified:st.verified,resend:'resetResend()',
        extra:(devCodeFor(st)?'<div class="code-hint"><span>Dev code: <b dir="ltr">'+esc(devCodeFor(st))+'</b></span><button class="otp-link" type="button" onclick="copyCode(\''+esc(devCodeFor(st))+'\')">Copy</button></div>':'')
          +'<div class="otp-under"><button type="button" class="otp-link otp-link-quiet" onclick="resetBack()">'+(st.channel==='email'?(ar?'غيّر الإيميل':'Change email'):(ar?'غيّر الرقم':'Change number'))+'</button></div>'})
      +'<button type="submit" class="otp-submit-sr" tabindex="-1" aria-hidden="true">'+(ar?'تحقق':'Verify')+'</button>'
      +'</form>';
  }else{
    body='<form class="form" onsubmit="resetPassword(event)">'
      +'<p class="muted">Code confirmed for <b dir="ltr">'+esc(st.channel==='email'?(st.emailHint||''):(st.phoneHint||''))+'</b></p>'
      +'<label>New password<input id="resetPassword1" type="password" required minlength="8" autocomplete="new-password"></label>'
      +'<label>Confirm new password<input id="resetPassword2" type="password" required minlength="8" autocomplete="new-password"></label>'
      +'<button class="btn primary">Change password</button>'
      +'<button class="btn ghost" type="button" onclick="resetBack()">Back</button>'
      +'</form>';
  }
  if(step===2)return title('Reset password',sub)+'<div class="otp-page">'+bar+body+'</div>';
  return title('Reset password',sub)+'<article class="card reset-card">'+bar+body+'</article>';
}
function resetMsg(id,message){
  const el=$('#'+id);
  if(!el)return;
  el.textContent=message||'';
  el.classList.toggle('show',Boolean(message));
}
function resetBusy(e,busyLabel){
  const btn=e&&e.target?e.target.querySelector('button.primary'):null;
  if(!btn)return;
  if(!btn.dataset.label)btn.dataset.label=btn.textContent;
  btn.disabled=Boolean(busyLabel);
  btn.textContent=busyLabel||btn.dataset.label;
}
async function resetLookup(e){
  if(e)e.preventDefault();
  const st=resetState();
  const login=e164OrRaw($('#resetNumber')?.value||'');
  resetMsg('rsLookupMsg','');
  if(!login){resetMsg('rsLookupMsg','Enter your phone, username or email');return}
  resetBusy(e,'Checking…');
  try{
    const d=await api('/api/auth/password/channels',{method:'POST',body:JSON.stringify({login})});
    st.login=login;st.phoneHint=d.phoneHint||'';st.emailHint=d.emailHint||'';st.channels=d.channels||[];
    if((st.channels||[]).length===1){resetBusy(e,null);return resetSend(st.channels[0])}
    resetBusy(e,null);
    render();
  }catch(x){
    resetBusy(e,null);
    resetMsg('rsLookupMsg',x.message||'Could not send the code');
    toast(x.message||'Could not send the code');
  }
}
// Step 1b: the code goes out on the channel the person picked.
async function resetSend(channel){
  const st=resetState();
  resetMsg('rsLookupMsg','');
  const ar=S.lang==='ar';
  try{
    const d=await api('/api/auth/password/forgot',{method:'POST',body:JSON.stringify({login:st.login,channel})});
    st.channel=channel;st.phoneHint=d.phoneHint||st.phoneHint||'';st.emailHint=d.emailHint||st.emailHint||'';
    st.devCode=d.devCode||'';st.step=2;
    render();
    setTimeout(()=>{const b=$('#rs0');if(b)b.focus()},90);
    toast(channel==='email'
      ?(ar?'بعتنالك كود على الإيميل':'Code sent to your email')
      :(ar?'بعتنالك كود على واتساب':'Code sent on WhatsApp'));
  }catch(x){
    resetMsg('rsLookupMsg',x.message||'Could not send the code');
    toast(x.message||'Could not send the code');
  }
}
async function resetCheckCode(e){
  if(e)e.preventDefault();
  const st=resetState();
  const code=otpValue('rs');
  if(code.length!==4){otpSetError('rs',S.lang==='ar'?'اكتب الأربع أرقام':'Enter the 4-digit code');return}
  if(st.busy)return;
  st.busy=true; otpBusy('rs',true);
  try{
    await api('/api/auth/password/check-code',{method:'POST',body:JSON.stringify({login:st.login,code,channel:st.channel||'whatsapp'})});
    otpClearError('rs');
    st.code=code; st.busy=false; st.verified=true;
    render();
    setTimeout(()=>{
      if(!st.verified)return;
      st.verified=false; st.step=3; render();
      setTimeout(()=>{const p=$('#resetPassword1');if(p)p.focus()},90);
    },1250);
  }catch(x){
    st.busy=false; otpBusy('rs',false);
    otpReject('rs',x.message||'That code is not correct');
  }
}
async function resetResend(){
  const st=resetState();
  if(!st.login)return;
  try{
    const channel=st.channel||'whatsapp';
    const d=await api('/api/auth/password/forgot',{method:'POST',body:JSON.stringify({login:st.login,channel})});
    st.phoneHint=d.phoneHint||st.phoneHint;st.emailHint=d.emailHint||st.emailHint;st.devCode=d.devCode||'';
    render();
    setTimeout(()=>{const b=$('#rs0');if(b)b.focus()},90);
    toast(S.lang==='ar'?(channel==='email'?'بعتنالك كود جديد على الإيميل':'بعتنالك كود جديد على واتساب'):(channel==='email'?'New code sent to your email':'New code sent on WhatsApp'));
  }catch(x){toast(x.message||'Could not send the code')}
}
function resetBack(){
  const st=resetState();
  st.step=Math.max(1,(Number(st.step)||1)-1);
  if(st.step===1)st.code='';
  render();
}
async function resetPassword(e){
  if(e)e.preventDefault();
  const st=resetState();
  const p1=$('#resetPassword1').value;
  if(p1!==$('#resetPassword2').value){toast('The two passwords do not match');return}
  resetBusy(e,'Saving…');
  try{
    await api('/api/auth/password/reset',{method:'POST',body:JSON.stringify({login:st.login,code:st.code,password:p1,confirmPassword:p1,channel:st.channel||'whatsapp'})});
    window.b4Reset=null;
    toast('Password changed. Sign in with the new one.');
    go('home');loginModal();
  }catch(x){
    resetBusy(e,null);
    if(/code/i.test(String(x.message||''))){st.step=2;render();setTimeout(()=>otpSetError('rs',x.message),90);return}
    toast(x.message||'Could not change the password');
  }
}
function render(){
  if(S.view==='exam-builder'&&$('#examQuestions'))collectExamQuestions();
  window.b4SaveView?.(S.view);
  // Keep the browser history aligned with in-app navigation so Android Back returns to the previous view.
  if(!window.b4HandlingPopState && S.view && history.state?.b4View!==S.view){
    history.pushState({...(history.state||{}),b4View:S.view},'',b4PathForView(S.view));
  }
  const themeNow=resolvedTheme();
  if(S.view==='developers'){try{trackDeveloperVisit()}catch(e){}}
  document.documentElement.dataset.theme=themeNow;
  document.documentElement.classList.toggle('dark',themeNow==='dark');
  document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';
  
  const previousView=lastAnimatedView;let v=S.view;
  if(window.b4TeacherExamLogsTimer){clearInterval(window.b4TeacherExamLogsTimer);window.b4TeacherExamLogsTimer=null}
  morphHtml($('#nav'),buildNav());
  let html=v==='home'?homeV()
    :v==='join'?joinV()
    :v==='reset'?resetV()
    :v==='teacher:exam-logs'?title(S.lang==='ar'?'سجلات الامتحانات':'Exam Logs',S.lang==='ar'?'سجل أنشطة الامتحانات فقط.':'Exam-related activity only.')+'<div id="teacherExamLogsRoot"></div>'
    :v==='exams'?examsV()
    :v==='results'?resultsV()
    :v==='reportBug'?reportBugV()
    :v==='suggestions'?suggestionsV()
    :v==='developers'?developersV()
    :v==='admin'?adminV()
    :v==='teacherCenter'?teacherCenterV()
    :v==='settings'?settingsV()
    :v==='exam-fullscreen'?examFullscreenV()
    :v==='exam-run'?examRunV()
    :v==='exam-locked'?examLockedV()
    :v==='exam-unavailable'?examUnavailableV()
    :v==='exam-result'?examResultV()
    :v==='exam-answers'?examAnswersV()
    :v==='exam-review'?examReviewV()
    :v==='exam-preview'?examPreviewV()
    :v==='exam-builder'?examBuilderV()
    :v.startsWith('admin:')?adminPage(v.slice(6))
    :examsV();
  morphHtml($('#content'),html);
  animatePageEntrance(previousView!==v);
  applySuperAdminCrown();
  if(S.me?.avatar_url&&$('#topAvatar'))$('#topAvatar').src=S.me.avatar_url;
  if(v==='teacher:exam-logs')teacherExamLogsLoad();
  if(v==='exam-builder'){
    if(!examDraft.length)examDraft=[{questionText:'',questionType:'MCQ',options:['','','',''],correctAnswer:'',points:1,timeLimitMinutes:1}];
    renderExamQuestions();bindExamBuilderHeader();bindExamBuilderDraftAutosave();
    // A refresh or a link straight to the builder brings back the draft that was
    // being worked on, instead of handing back an empty page.
    const untouched=!examBuilderHeader.title&&!examDraft.some(question=>String(question.questionText||'').trim());
    if(untouched&&!examBuilderRestoring){
      examBuilderRestoring=true;
      restoreExamBuilderDraft().then(draft=>{
        if(!draft||S.view!=='exam-builder')return;
        examDraft=(draft.questions||[]).length?draft.questions:examDraft;
        examBuilderHeader={title:draft.title||'',description:draft.description||'',endsAt:draft.endsAt||'',duration:draft.duration?String(draft.duration):''};
        render();
      }).catch(()=>{});
    }
  }
  if(v==='results'||(v==='exams'&&String(S.me?.role||'')==='TAKER'))loadResults();
  if(v==='home')loadHomeStats();
  if(v==='developers')loadDevelopersPublic();
  if(v==='suggestions'&&S.me)loadSuggestions();
  if(v==='admin')adminLoad('');else if(v.startsWith('admin:'))adminLoad(v.slice(6));
  if(v==='exam-answers')examAnswersLoop(S.examAnswers?.examId);
  if(S.lang==='ar')applyArabicUiTranslations($('#content')||document.body);
  enhancePasswordFields($('#content'));
  if(S.view==='exam-run'){window.examTimerTick?.();window.pqTimerTick?.();}
  updateMobileDock();
}

function adminPage(p){
  if(!isAdminAccount())return title('Admin center','This page is for admins only.')+adminEmpty('Ask the owner of the site to make your account an admin.');
  const pages={accounts:['Accounts','Every user and admin account.'],exams:['Exams','Every exam on the site, whoever made it.'],submissions:['Submissions','Every attempt, newest first.'],reports:['Reports','User reports sent from the site.'],suggestions:['Suggestions','Ideas people sent from the Suggestions page.'],developers:['Developers','The people behind the site, shown on the Developers page.'],activity:['Logs','Every action recorded on the site, newest first.'],visitors:['Visitors','Everyone who opened the site, newest first.'],devvisits:['Developers visits','Everyone who opened the Developers page, newest first.'],wamsgs:['WhatsApp messages','Send a message to one number or to everyone, with an optional button.'],whatsapp:['WhatsApp sender','The number that sends the codes.']};
  const ar=S.lang==='ar';
  const meta=p==='visitors'?[ar?'الزوار':'Visitors',ar?'كل اللي فتحوا الموقع، الأحدث الأول.':'Everyone who opened the site, newest first.']
    :p==='devvisits'?[ar?'زيارات المطورين':'Developers visits',ar?'كل اللي فتحوا صفحة المطورين، الأحدث الأول.':'Everyone who opened the Developers page, newest first.']
    :p==='wamsgs'?[ar?'رسايل واتساب':'WhatsApp messages',ar?'ابعت رسالة لرقم واحد أو لكل المسجلين، ومعاها زرار لو حبيت.':'Send a message to one number or to everyone, with an optional button.']
    :(pages[p]||['Admin center','']);
  return title(meta[0],meta[1])+adminTabs('admin:'+p)+'<div id="adminRoot"><div class="card empty">Loading…</div></div>';
}


async function loadMe(){
  try{
    const d=await api('/api/auth/me');
    S.me=d.user;
    S.offlineMode=false;
    try{
      const ns=await api('/api/notifications/settings');
      S.notificationSettings={...(S.notificationSettings||{}),...(ns.settings||{})};
      S.vapidPublicKey=ns.vapidPublicKey||'';
      await reconcileDeviceNotificationState();
    }catch{S.notificationSettings={...(S.notificationSettings||{}),push_enabled:0};S.vapidPublicKey=''}
    ensureGlobalRealtime();
  }catch(error){
    S.me=null;S.offlineMode=false;S.notificationSettings={exam_notifications:1,exam_results:1,system_notifications:1,push_enabled:0};S.vapidPublicKey='';
    if(!['join','home','login','signup','reset','developers','settings'].includes(S.view))S.view='home';
  }
  await loadData();render();updateNotificationBadge();liveDataLoop();
  if(S.me)maybeEnableDeviceNotifications();
}
async function loadData(){
  if(!S.me)return;
  try{
    const d=await api('/api/bootstrap');
    const server=Number(d.server_now_ms)||Date.now();
    S.serverNowMs=server;
    if(!Number.isFinite(Number(S.serverClockOffsetMs))||!S.serverClockOffsetMs)S.serverClockOffsetMs=server-Date.now();
    S.notifications=d.notifications||[];
    S.error='';
    await loadExams();
  }catch(e){S.error=e.message}
}

async function loadExams(){
  if(!S.me)return;
  try{const d=await api('/api/exams/live');S.exams=d.exams||[];S.serverNowMs=Number(d.server_now_ms)||S.serverNowMs;}catch(e){S.exams=S.exams||[]}
}


async function login(e){e.preventDefault();try{const who=e164OrRaw($('#loginNumber')?.value||'');await api('/api/auth/login',{method:'POST',body:JSON.stringify({login:who,password:$('#loginPassword').value})});close();await loadMe();toast('Login successful ✓');const next=String(window.b4NextAfterLogin||'');window.b4NextAfterLogin='';if(next.charAt(0)==='/'&&next.charAt(1)!=='/'){location.assign(next);return}if(S.pendingExamId)startExam(S.pendingExamId)}catch(x){toast(x.message)}}
function loginModal(){window.b4SignupReturnToLogin=false;modal('<div class="modalhead"><h2>'+t('login')+'</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="login(event)"><label>Phone, username or email<input id="loginNumber" type="text" autocomplete="username" autocapitalize="none" spellcheck="false"></label><label>Password<input id="loginPassword" type="password" required autocomplete="current-password"></label>'
+(S.lang==='ar'
  ?'<p class="auth-note">إحنا عمرنا ما بنطلب كلمة السر ولا الكود في رسالة. <a href="/about.html" target="_blank" rel="noopener">اعرف أكتر</a></p>'
  :'<p class="auth-note">We never ask for your password or a code by message. <a href="/about.html" target="_blank" rel="noopener">Read more</a></p>')
+'<button class="btn primary">'+t('login')+(S.lang==='ar'?' ←':' →')+'</button></form>'+googleButton()+ '<button class="btn ghost" onclick="b4Close();window.b4Reset=null;go(\'reset\')">Forgot password?</button><button class="btn ghost" onclick="signupModal(true)">Create account</button>')}
// Sign in with Google: only an account that already exists gets in, so the
// button leads to Google and the callback decides.
function googleButton(){
  const ar=S.lang==='ar';
  return '<div class="auth-or"><span>'+(ar?'أو':'or')+'</span></div>'
    +'<button class="btn ghost google-login" type="button" onclick="location.href=\'/api/auth/google/start?flow=login\'">'
    +'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'
    +(ar?'الدخول بجوجل':'Continue with Google')+'</button>'
    +'<p class="auth-note">'+(ar?'لازم يكون عندك حساب على الموقع بنفس الإيميل.':'You need an existing account with the same email.')+'</p>';
}



function notificationPermissionModal(){
  const ar=S.lang==='ar',alreadyEnabled=typeof Notification!=='undefined'&&Notification.permission==='granted'&&Number(S.notificationSettings?.push_enabled)===1;
  modal(
    '<div class="modalhead"><div><h2>'+icon('bell')+' '+(ar?(alreadyEnabled?'تأكيد بيانات الجهاز':'تفعيل إشعارات امتحني شكرا'):(alreadyEnabled?'Confirm Device Details':'Enable notifications'))+'</h2><p class="muted">'+(ar?'فعّل الإشعارات عشان توصلك الرسائل والامتحانات والواجبات حتى لو B4 مقفول':'Allow notifications so you can receive exam and result alerts even when the site is closed.')+'</p></div><button class="close" onclick="b4Close()">×</button></div>'+
    '<div class="card" style="margin:12px 0"><b>'+icon('device')+' '+(ar?'بيانات الجهاز والإشعارات':'Device notifications and details')+'</b><p class="muted" style="margin:6px 0 0">'+(ar?'بموافقتك، هيتسجل نوع الجهاز والمتصفح ونظام التشغيل واللغة والمنطقة الزمنية ودقة الشاشة ووقت التفعيل. البيانات دي هيشوفها الـ Super Admin فقط.':'With your consent, we save your device type, browser, operating system, language, timezone and screen resolution so alerts reach the right device. Only the site admin can view these details.')+'</p></div>'+
    '<div class="actions-row"><button class="btn ghost" onclick="b4Close()">'+(ar?'لاحقًا':'Later')+'</button><button class="btn primary" onclick="requestDeviceNotificationPermission({fromUser:true,closePrompt:true})">'+(ar?(alreadyEnabled?'موافق ومتابعة':'السماح بالإشعارات'):(alreadyEnabled?'Confirm & Continue':'Allow Notifications'))+' →</button></div>'
  );
}
async function requestDeviceNotificationPermission({fromUser=false,closePrompt=false}={}){
  try{
    if(!('Notification' in window)){toast(S.lang==='ar'?'المتصفح لا يدعم إشعارات الجهاز':'This browser does not support device notifications');return false;}
    if(!window.isSecureContext){toast(S.lang==='ar'?'إشعارات الجهاز تحتاج HTTPS':'Device notifications require HTTPS');return false;}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)){toast(S.lang==='ar'?'إشعارات الجهاز غير مدعومة هنا — جرّب Chrome':'Device notifications are not supported here — try Chrome');return false;}
    toast(S.lang==='ar'?'جاري تفعيل إشعارات الجهاز…':'Enabling device notifications…');
    let permission=Notification.permission;
    if(permission==='default')permission=await Notification.requestPermission();
    if(permission!=='granted'){toast(permission==='denied'?(S.lang==='ar'?'الإشعارات مقفولة من إعدادات المتصفح — اسمح بها للموقع ثم جرّب مرة أخرى':'Notifications are blocked in browser settings — allow them for this site and try again'):(S.lang==='ar'?'لم يتم السماح بالإشعارات':'Notification permission was not granted'));return false;}
    if(!S.me){toast(S.lang==='ar'?'لازم تسجل دخول الأول':'Please log in first');return false;}
    localStorage.setItem('b4DeviceInfoConsent','yes');
    localStorage.setItem('b4NotificationPermission','granted');
    const ok=await syncPushSubscription(true);
    if(!ok)return false;
    const d=await api('/api/notifications/settings',{method:'PATCH',body:JSON.stringify({...S.notificationSettings,chat_messages:1,class_chat_messages:1,class_chat_reply:1,teacher_chat_messages:1,teacher_chat_reply:1,exam_notifications:1,exam_results:1,announcement_notifications:1,assignment_notifications:1,resource_notifications:1,system_notifications:1,push_enabled:1})});
    S.notificationSettings={...(S.notificationSettings||{}),...(d.settings||{}),push_enabled:1};
    render();
    if(closePrompt)b4Close();
    toast(S.lang==='ar'?'تم تفعيل إشعارات الجهاز ✓':'Device notifications enabled ✓');
    return true;
  }catch(e){console.error('Device notifications:',e);toast((S.lang==='ar'?'فشل تفعيل الإشعارات: ':'Could not enable notifications: ')+(e?.message||'Unknown error'));return false;}
}
async function reconcileDeviceNotificationState(){
  try{
    const enabled=Number(S.notificationSettings?.push_enabled)===1;
    if(!enabled)return;
    const permission=typeof Notification!=='undefined'?Notification.permission:'unsupported';
    let subscription=null;
    if(permission==='granted'&&'serviceWorker' in navigator&&'PushManager' in window){
      const registration=await navigator.serviceWorker.getRegistration('/');
      subscription=registration?await registration.pushManager.getSubscription():null;
    }
    if(permission!=='granted'||!subscription){
      const next={...(S.notificationSettings||{}),push_enabled:0};
      S.notificationSettings=next;
      await api('/api/notifications/settings',{method:'PATCH',body:JSON.stringify(next)});
    }
  }catch(error){console.warn('Could not verify device notification state:',error?.message||error)}
}
async function maybeEnableDeviceNotifications(){
  try{
    if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))return;
    // Device notifications stay OFF until the user explicitly enables them.
    // Having browser permission alone must never turn B4 notifications on.
    if(!S.me||Number(S.notificationSettings?.push_enabled)!==1)return;
    if(Notification.permission!=='granted')return;
    if(localStorage.getItem('b4DeviceInfoConsent')!=='yes')return;
    localStorage.setItem('b4NotificationPermission','granted');
    await syncPushSubscription(false);
  }catch{}
}
function base64ToUint8Array(base64){const pad='='.repeat((4-base64.length%4)%4),s=(base64+pad).replace(/-/g,'+').replace(/_/g,'/');const raw=atob(s);return Uint8Array.from([...raw].map(ch=>ch.charCodeAt(0)))}
async function syncPushSubscription(showErrors=true){
  try{
    if(!('serviceWorker' in navigator)||!('PushManager' in window))throw Error('Push notifications are not supported by this browser');
    if(!window.isSecureContext)throw Error('Push notifications require HTTPS');
    const cfg=S.vapidPublicKey?{vapidPublicKey:S.vapidPublicKey}:await api('/api/notifications/settings');
    const publicKey=cfg.vapidPublicKey;if(!publicKey)throw Error('Push notifications are not configured on the server');
    if(Notification.permission!=='granted')throw Error(Notification.permission==='denied'?'Browser notifications are blocked. Allow them for this site.':'Notification permission is required');
    // Always register the current worker script. getRegistration() alone does not
    // trigger an update check, so returning users could remain on a stale worker.
    let registration=await navigator.serviceWorker.register('/sw.js?v=push13',{scope:'/',updateViaCache:'none'});
    try{await registration.update();}catch(updateError){console.warn('B4 service worker update check failed:',updateError?.message||updateError);}
    registration=await navigator.serviceWorker.ready;
    let subscription=await registration.pushManager.getSubscription();
    if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64ToUint8Array(publicKey)});
    const ua=navigator.userAgent||'',uaData=navigator.userAgentData||{},platform=String(uaData.platform||navigator.platform||'Unknown'),model=String(uaData.model||'').trim();
    const osName=/Android/i.test(ua)?'Android':/iPhone|iPad|iPod/i.test(ua)?'iOS':/Windows/i.test(ua)?'Windows':/Mac OS|Macintosh/i.test(ua)?'macOS':/CrOS/i.test(ua)?'ChromeOS':/Linux/i.test(ua)?'Linux':platform;
    const browserName=/SamsungBrowser/i.test(ua)?'Samsung Internet':/Edg\//i.test(ua)?'Microsoft Edge':/OPR\//i.test(ua)?'Opera':/Firefox\//i.test(ua)?'Firefox':/Chrome\//i.test(ua)?'Chrome':/Safari\//i.test(ua)?'Safari':'Other browser';
    const deviceType=uaData.mobile||/Android|iPhone|iPod|Mobile/i.test(ua)?'Mobile':/iPad|Tablet/i.test(ua)?'Tablet':'Desktop',samsungModel=ua.match(/SM-[A-Z0-9]+/i)?.[0]||'';
    const deviceName=model||(samsungModel?'Samsung '+samsungModel:deviceType==='Mobile'?(osName+' phone'):deviceType==='Tablet'?(osName+' tablet'):(osName+' computer'));
    const deviceInfo={deviceName,browserName,osName,deviceType,platform,language:navigator.language||'',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'',screenResolution:screen.width+'x'+screen.height};
    await api('/api/notifications/push/subscribe',{method:'POST',body:JSON.stringify({...subscription.toJSON(),deviceInfo})});
    S.notificationSettings={...(S.notificationSettings||{}),push_enabled:1};updateNotificationBadge();return true;
  }catch(e){console.error('B4 push subscription:',e);if(showErrors)toast(e?.message||'Could not enable device notifications');return false;}
}

async function togglePushNotifications(enabled){
  if(!enabled){
    try{
      const registration=await navigator.serviceWorker.ready;
      const sub=await registration.pushManager.getSubscription();
      await api('/api/notifications/push/unsubscribe',{method:'POST',body:JSON.stringify({endpoint:sub?.endpoint||''})});
      if(sub)await sub.unsubscribe();
      S.notificationSettings={...(S.notificationSettings||{}),push_enabled:0};
      render();
      toast('Device notifications disabled');
    }catch(e){toast(e.message||'Could not disable device notifications')}
    return;
  }
  await requestDeviceNotificationPermission({fromUser:true});
}
async function toggleNotificationSetting(key,enabled){
  try{
    const next={...(S.notificationSettings||{}),[key]:enabled?1:0};
    const d=await api('/api/notifications/settings',{method:'PATCH',body:JSON.stringify(next)});
    S.notificationSettings=d.settings||next;render();toast(enabled?'Notification enabled ✓':'Notification disabled');
  }catch(e){toast(e.message)}
}
function updateNotificationBadge(){const count=(S.notifications||[]).filter(n=>!n.read_at).length;const dot=$('#bell i');if(dot)dot.style.display=count?'block':'none';const mobile=$('#mobileAlerts');if(mobile)mobile.innerHTML='♢'+(count?' <sup>'+Math.min(count,99)+'</sup>':'')+'<br>Alerts'}
async function markNotificationRead(id){try{await api('/api/notifications/'+id+'/read',{method:'POST'});S.notifications=(S.notifications||[]).map(n=>Number(n.id)===Number(id)?{...n,read_at:new Date().toISOString()}:n);updateNotificationBadge()}catch{}}
function openNotificationTarget(id){const n=(S.notifications||[]).find(x=>Number(x.id)===Number(id));if(!n)return;if(n.id)markNotificationRead(n.id);close();const type=String(n.type||'');const entityId=Number(n.entity_id||0);if(type.includes('exam')){go('exams');if(entityId)setTimeout(()=>startExam(entityId),80)}else go('exams')}
async function notificationTime(value){
  if(!value)return '';
  const d=new Date(value);
  if(Number.isNaN(d.getTime()))return String(value);
  return d.toLocaleString(S.lang==='ar'?'ar-EG':'en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false});
}
function notificationMeta(n){
  const type=String(n?.type||'');
  if(type==='class_chat_message'||type==='class_chat_reply')return {icon:icon('chat'),tone:'chat',label:'Chat'};
  if(type==='teacher_chat_message'||type==='teacher_chat_reply')return {icon:icon('users'),tone:'teacher',label:'Teacher Chat'};
  if(type==='exam'||type==='exam_submission'||type==='exam_result')return {icon:icon('exam'),tone:'exam',label:'Exam'};
  if(type==='announcement')return {icon:icon('megaphone'),tone:'announcement',label:'Announcement'};
  if(type==='assignment'||type==='assignment_submission')return {icon:icon('check'),tone:'assignment',label:'Assignment'};
  if(type==='resource')return {icon:icon('book'),tone:'resource',label:'Resource'};
  
  return {icon:icon('gear'),tone:'system',label:'System'};
}
async function openNotifications(filter='all'){
  try{
    await loadData();
    const all=S.notifications||[];
    const ar=S.lang==='ar';
    const unread=all.filter(n=>!n.read_at).length;
    const list=filter==='unread'?all.filter(n=>!n.read_at):all;
    const items=list.length?list.map((n,i)=>{
      const meta=notificationMeta(n);
      return '<div class="notification-row '+(n.read_at?'':'unread')+'" style="--notification-i:'+i+';" data-notification-id="'+Number(n.id)+'">'+
        '<button class="notification-main" type="button" onclick="openNotificationTarget('+Number(n.id)+')" style="display:flex;align-items:center;gap:10px;flex:1;background:none;border:0;color:inherit;text-align:inherit;padding:0;min-width:0">'+
          '<span class="notification-dot"></span><span class="notification-icon '+meta.tone+'">'+meta.icon+'</span>'+
          '<span class="notification-copy"><span class="notification-title">'+esc(n.title)+'</span><span class="notification-body">'+esc(n.body||'')+'</span><span class="notification-type">'+esc(meta.label)+'</span></span>'+
          '<span class="notification-time">'+esc(notificationTime(n.created_at))+'</span>'+
        '</button>'+
        '<div class="notification-row-actions"><button class="btn ghost" title="'+(n.read_at?(ar?'مقروء':'Read'):(ar?'تحديد كمقروء':'Mark read'))+'" onclick="event.stopPropagation();markNotificationRead('+Number(n.id)+');setTimeout(()=>openNotifications(\''+filter+'\'),120)">'+(n.read_at?'✓':'○')+'</button><button class="btn danger" title="'+(ar?'حذف':'Delete')+'" onclick="event.stopPropagation();deleteNotification('+Number(n.id)+')">×</button></div>'+
      '</div>';
    }).join(''):'<div class="notification-empty"><span>'+icon('bell')+'</span><b>'+(filter==='unread'?(ar?'لا توجد إشعارات غير مقروءة':'No unread notifications'):(ar?'لا توجد إشعارات':'No notifications'))+'</b><small>'+(ar?'كل شيء محدث':'You are all caught up')+'</small></div>';
    modal('<div class="notification-modal">'+
      '<div class="notification-head"><div class="notification-heading"><span class="notification-heading-icon">'+icon('bell')+'</span><div><h2>'+(ar?'الإشعارات':'Notifications')+'</h2><p>'+(unread?unread+' '+(ar?'غير مقروء':'unread'):(ar?'كل الإشعارات مقروءة':'Everything is read'))+'</p></div></div>'+
      '<div class="notification-actions"><button class="btn ghost" onclick="openNotifications(\'all\')">'+(ar?'الكل':'All')+'</button><button class="btn ghost" onclick="openNotifications(\'unread\')">'+(ar?'غير مقروء':'Unread')+(unread?' <span>'+unread+'</span>':'')+'</button><button class="btn ghost notification-readall" onclick="markAllNotifications()">'+(ar?'قراءة الكل':'Mark all read')+'</button><button class="btn danger" onclick="deleteReadNotifications();">'+(ar?'حذف المقروء':'Delete read')+'</button><button class="close notification-close" onclick="b4Close()">×</button></div></div>'+
      '<div class="notification-list">'+items+'</div></div>');
  }catch(e){toast(e.message)}
}
async function markAllNotifications(){
  try{await api('/api/notifications/read-all',{method:'POST'});S.notifications=(S.notifications||[]).map(n=>({...n,read_at:new Date().toISOString()}));updateNotificationBadge();openNotifications('all');toast('All notifications marked as read ✓')}catch(e){toast(e.message)}
}
async function deleteNotification(id){
  try{await api('/api/notifications/'+id,{method:'DELETE'});S.notifications=(S.notifications||[]).filter(n=>Number(n.id)!==Number(id));updateNotificationBadge();openNotifications('all')}catch(e){toast(e.message)}
}
async function deleteReadNotifications(){
  try{await api('/api/notifications/read',{method:'DELETE'});S.notifications=(S.notifications||[]).filter(n=>!n.read_at);updateNotificationBadge();openNotifications('all');toast('Read notifications deleted')}catch(e){toast(e.message)}
}



















 
function passwordModal(){modal('<div class="modalhead"><h2>Change password</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="changePassword(event)"><label>Current password<input id="oldPw" type="password" required></label><label>New password<input id="newPw" type="password" minlength="8" required></label><button class="btn primary">Save</button></form>')}
async function changePassword(e){e.preventDefault();try{await api('/api/auth/password',{method:'POST',body:JSON.stringify({currentPassword:$('#oldPw').value,newPassword:$('#newPw').value})});close();toast('Password changed ✓')}catch(x){toast(x.message)}}


async function logout(){await api('/api/auth/logout',{method:'POST'}).catch(()=>{});if(window.realtimeStream){window.realtimeStream.close();window.realtimeStream=null}if(window.teacherRealtimeStream){window.teacherRealtimeStream.close();window.teacherRealtimeStream=null}if(window.globalRealtimeStream){window.globalRealtimeStream.close();window.globalRealtimeStream=null}clearInterval(window.liveFallbackTimer);S.me=null;S.offlineMode=false;try{localStorage.removeItem('b4OfflineUser')}catch{}clearInterval(window.profileSyncTimer);S.view='home';try{history.replaceState({},'','/')}catch(e){}await loadData();render();window.scrollTo(0,0);toast('Logged out')}















function patchLiveCards(selector,items,renderItem){
  const root=document.querySelector(selector);
  if(!root)return;
  const nextItems=Array.isArray(items)?items:[];
  const existing=[...root.children].filter(el=>el.dataset?.liveId);
  const byId=new Map(existing.map(el=>[String(el.dataset.liveId),el]));
  const keep=new Set();
  if(!nextItems.length){
    if(existing.length===0)return;
    root.innerHTML='<div class="card empty">No items yet.</div>';
    return;
  }
  root.querySelectorAll(':scope > .empty, :scope > .card.empty').forEach(el=>el.remove());
  nextItems.forEach(item=>{
    const id=String(item.id);
    let node=byId.get(id);
    const holder=document.createElement('div');
    holder.innerHTML=String(renderItem(item)).trim();
    const next=holder.firstElementChild;
    if(!next)return;
    next.dataset.liveId=id;
    if(node){
      keep.add(id);
      if(node.outerHTML!==next.outerHTML){
        node.replaceWith(next);
        node=next;
      }
    }else{
      node=next;
      keep.add(id);
    }
    root.appendChild(node);
  });
  existing.forEach(node=>{
    if(!keep.has(String(node.dataset.liveId)))node.remove();
  });
}























function teacherExamLogsLoad(options={}){const r=$('#teacherExamLogsRoot');if(!r||window.b4TeacherExamLogsBusy)return;const silent=!!options.silent;window.b4TeacherExamLogsBusy=true;api('/api/teacher/exam-logs',{cache:'no-store'}).then(d=>{if(!r.isConnected||S.view!=='teacher:exam-logs')return;const rows=(d.activity||[]).map(x=>({...x,kind:'activity'})).sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));const signature=JSON.stringify(rows);window.__b4TeacherExamLogRows=rows;window.__b4LogRows=rows;if(silent&&signature===window.__b4TeacherExamLogSignature)return;window.__b4TeacherExamLogSignature=signature;const html='<div class="logs-toolbar"><div><b>'+rows.length+'</b> events</div><span class="muted">Exam activity · Live · Tap any log for details</span></div><div class="log-list">'+(rows.map(logRowHTML).join('')||'<div class="empty">No exam activity yet.</div>')+'</div>';if(r.innerHTML!==html)r.innerHTML=html;}).catch(e=>{if(!silent)r.innerHTML='<div class="card notice">'+esc(e.message)+'</div>'}).finally(()=>{window.b4TeacherExamLogsBusy=false})}
function adminLoad(p){
  if(!isAdminAccount())return;
  if(p==='accounts')return loadAccounts();
  if(p==='exams')return adminExams();
  if(p==='submissions')return adminSubmissions();
  if(p==='reports')return adminReports();
  if(p==='suggestions')return adminSuggestions();
  if(p==='developers')return adminDevelopers();
  if(p==='activity')return adminActivity();
  if(p==='visitors')return loadVisitors();
  if(p==='devvisits')return loadDeveloperVisits();
  if(p==='wamsgs')return adminWhatsappMessages();
  if(p==='whatsapp')return adminWhatsapp();
  return adminOverview();
}
async function adminOverview(){
  const r=$('#adminRoot');if(!r)return;
  try{
    const d=await api('/api/admin/overview');
    const a=d.accounts||{},e=d.exams||{},su=d.submissions||{},c=d.codes||{},ac=d.activity||{};
    const stat=(label,value,hint)=>'<article class="card admin-stat"><small>'+esc(label)+'</small><b>'+Number(value||0)+'</b><span class="muted">'+esc(hint||'')+'</span></article>';
    r.innerHTML='<div class="grid c4 admin-stats">'+
      stat('Accounts',a.total,Number(a.admins||0)+' admin')+
      stat('Exams',e.total,Number(e.live||0)+' open now')+
      stat('Submissions',su.total,Number(su.submitted||0)+' finished')+
      stat('Codes sent (24h)',c.today,'WhatsApp verification')+
    '</div>'+
    '<div class="grid c2">'+
      '<article class="card"><div class="head"><h3>Jump to</h3></div><div class="actions-row">'+
        ADMIN_TABS.slice(1).map(([v,l])=>'<button class="btn ghost" onclick="go(\''+v+'\')">'+l+'</button>').join('')+
      '</div></article>'+
      '<article class="card"><div class="head"><h3>Last 24 hours</h3></div><p class="muted">'+Number(ac.n||0)+' recorded actions. The Logs tab has the full list.</p><button class="btn ghost" onclick="go(\'admin:activity\')">Open logs</button></article>'+
    '</div>';
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load the overview')+'</div>'}
}
async function adminExams(){
  const r=$('#adminRoot');if(!r)return;
  try{
    const d=await api('/api/admin/exams');
    const rows=d.exams||[];
    r.innerHTML='<div class="admin-summary"><b>'+rows.length+'</b> <span class="muted">exams</span></div>'+
      '<div class="card tablewrap"><table class="table admin-table"><thead><tr><th>Exam</th><th class="hide-sm">Owner</th><th class="hide-sm">Questions</th><th class="hide-sm">Attempts</th><th>Status</th><th class="hide-sm">Created</th><th></th></tr></thead><tbody>'+
      (rows.length?rows.map(x=>'<tr><td><b>'+esc(x.title)+'</b><small class="muted" dir="ltr"> '+esc(x.code||'')+'</small></td>'+
        '<td class="hide-sm">'+esc(x.owner||'—')+'</td><td class="hide-sm">'+Number(x.questions||0)+'</td><td class="hide-sm">'+Number(x.attempts||0)+'</td>'+
        '<td><span class="badge '+(String(x.status)==='OPEN'?'good':'')+'">'+esc(x.status||'—')+'</span></td>'+
        '<td class="muted hide-sm">'+esc(adminDate(x.created_at))+'</td>'+
        '<td class="admin-row-actions"><button class="btn ghost" onclick="adminExamSubmissions('+Number(x.id)+')">Submissions</button>'+
        '<button class="btn danger" onclick="delAPI(\'/api/admin/exams/'+Number(x.id)+'\',\'Exam deleted\')">Delete</button></td></tr>').join(''):'<tr><td colspan="7">No exams yet.</td></tr>')+
      '</tbody></table></div>';
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load exams')+'</div>'}
}
function adminExamSubmissions(id){
  S.adminExamFilter=Number(id)||null;
  go('admin:submissions');
}
async function adminSubmissions(){
  const r=$('#adminRoot');if(!r)return;
  try{
    const d=await api('/api/admin/submissions');
    let rows=d.submissions||[];
    if(S.adminExamFilter)rows=rows.filter(x=>Number(x.exam_id)===Number(S.adminExamFilter));
    const filterLine=S.adminExamFilter?'<div class="admin-filter">Showing one exam. <button class="btn ghost" onclick="S.adminExamFilter=null;adminSubmissions()">Show all</button></div>':'';
    r.innerHTML=filterLine+'<div class="admin-summary"><b>'+rows.length+'</b> <span class="muted">attempts</span></div>'+
      '<div class="card tablewrap"><table class="table admin-table"><thead><tr><th>Taker</th><th class="hide-sm">Exam</th><th>Status</th><th>Score</th><th class="hide-sm">Started</th><th class="hide-sm">Submitted</th></tr></thead><tbody>'+
      (rows.length?rows.map(x=>'<tr><td><b>'+esc(x.taker_name||'—')+'</b></td>'+
        '<td class="hide-sm">'+esc(x.exam_title||'—')+'</td>'+
        '<td><span class="badge '+(String(x.status)==='SUBMITTED'?'good':'')+'">'+esc(x.status||'—')+'</span></td>'+
        '<td>'+(x.score===null||x.score===undefined?'—':esc(String(x.score)))+'</td>'+
        '<td class="muted hide-sm">'+esc(adminDate(x.started_at))+'</td>'+
        '<td class="muted hide-sm">'+esc(adminDate(x.submitted_at))+'</td></tr>').join(''):'<tr><td colspan="6">No submissions yet.</td></tr>')+
      '</tbody></table></div>';
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load submissions')+'</div>'}
}
// The Logs panel: every recorded action on the site, drawn in the same row style
// the rest of the admin uses, with a filter bar that narrows by text, action or person.
async function adminActivity(){
  const r=$('#adminRoot');if(!r)return;
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  try{
    const d=await api('/api/admin/activity',{cache:'no-store'});
    const rows=(d.activity||[]).map(x=>({...x,kind:'activity',actor_name:x.actor_name||x.actor||'system'})).sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
    window.__b4LogRows=rows;
    window.__b4AdminLogRows=rows;
    const uniq=k=>[...new Set(rows.map(x=>String(x[k]||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    const pick=(id,label,list)=>'<label class="logs-field"><select id="'+id+'" onchange="filterLogs()"><option value="">'+esc(label)+'</option>'+
      list.map(v=>'<option value="'+esc(v)+'">'+esc(String(v).replaceAll('_',' '))+'</option>').join('')+'</select></label>';
    r.innerHTML=
      '<div class="logs-toolbar"><div><b id="logsShown">'+rows.length+'</b> <span class="muted" id="logsCountLabel">'+L('حدث','events')+'</span></div><span class="muted">'+L('مباشر · اضغط على أي سجل للتفاصيل','Live · Tap any log for details')+'</span></div>'+
      '<div class="logs-filter">'+
        '<label class="logs-field grow"><input id="logsSearch" type="search" autocomplete="off" placeholder="'+L('دوّر بالاسم أو الإجراء…','Search by name, action or detail…')+'" oninput="filterLogs()"></label>'+
        pick('logsAction',L('كل الإجراءات','All actions'),uniq('action'))+
        pick('logsActor',L('كل الأشخاص','Everyone'),uniq('actor_name'))+
      '</div>'+
      '<div class="log-list" id="logsList"></div>';
    filterLogs();
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load logs')+'</div>'}
}
function filterLogs(){
  const list=$('#logsList');if(!list)return;
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  const rows=window.__b4AdminLogRows||[];
  const val=id=>String(($(id)||{}).value||'');
  const q=val('#logsSearch').trim().toLowerCase(),action=val('#logsAction'),actor=val('#logsActor');
  const shown=rows.filter(x=>{
    if(action&&String(x.action||'')!==action)return false;
    if(actor&&String(x.actor_name||'')!==actor)return false;
    if(!q)return true;
    return [x.action,x.actor_name,x.entity_type,x.entity_id,x.details].map(v=>String(v==null?'':v)).join(' ').toLowerCase().includes(q);
  });
  list.innerHTML=shown.length?shown.map(logRowHTML).join(''):'<div class="empty">'+L('مفيش سجلات مطابقة للفلتر ده.','No logs match this filter.')+'</div>';
  const c=$('#logsShown');if(c)c.textContent=String(shown.length);
  const label=$('#logsCountLabel');if(label)label.textContent=shown.length===rows.length?L('حدث','events'):L('من '+rows.length+' حدث','of '+rows.length+' events');
}
// A visitor session is recorded once per page load: what browser, what device,
// where from. It is what the Visitors panel in the Admin center reads back.
// What the browser will say about itself. Shared by the visitor record and the
// Developers-page record, so both describe a device the same way.
async function visitorPayload(){
  {
    const ua=String(navigator.userAgent||'');
    const pick=(re)=>{const m=ua.match(re);return m?m[1]+' '+(m[2]||''):''};
    const browser=(pick(/(EdgA?|EdgiOS)\/([\d.]+)/)||pick(/(OPR)\/([\d.]+)/)||pick(/(Chrome)\/([\d.]+)/)||pick(/(Firefox)\/([\d.]+)/)||pick(/(Version)\/([\d.]+).*Safari/)||pick(/(Safari)\/([\d.]+)/)||'Unknown').replace(/^Version /,'Safari ');
    // The user agent no longer carries a real Android or Windows version: since
    // Chrome 110 every Android phone reports "Android 10" on model "K", Windows 11
    // reports the same "Windows NT 10.0" as Windows 10, and Safari freezes macOS at
    // 10.15.7. The browser's own client hints still have the truth, so the version
    // is read from there and never invented from the user agent text.
    const uaData=navigator.userAgentData||null;
    let hints={};
    try{if(uaData&&uaData.getHighEntropyValues)hints=await uaData.getHighEntropyValues(['model','platformVersion','architecture']);}catch(e){}
    const hintPlatform=String((uaData&&uaData.platform)||'').toLowerCase();
    const platformVersion=String(hints.platformVersion||'');
    const hintMajor=Number(platformVersion.split('.')[0])||0;
    const deviceModel=String(hints.model||'');
    const architecture=String(hints.architecture||'');
    const isAndroid=/android/i.test(ua)||hintPlatform==='android';
    const isWindows=/windows nt/i.test(ua)||hintPlatform==='windows';
    const isAppleMobile=/iphone|ipod|ipad/i.test(ua);
    const isMac=/mac os x/i.test(ua)&&!isAppleMobile;
    let operatingSystem;
    if(isAndroid)operatingSystem=hintMajor?'Android '+hintMajor:'Android';
    else if(isWindows)operatingSystem=hintMajor>=13?'Windows 11':(hintMajor===10?'Windows 10':'Windows');
    else if(isAppleMobile)operatingSystem=(pick(/(iPhone OS|iOS) ([\d_]+)/i)||'iOS').replace(/_/g,'.');
    else if(/cros/i.test(ua))operatingSystem='ChromeOS';
    else if(isMac)operatingSystem='macOS';
    else if(/linux/i.test(ua)||hintPlatform==='linux')operatingSystem='Linux';
    else operatingSystem='Unknown';
    const deviceType=/tablet|ipad/i.test(ua)?'Tablet':/mobile|iphone|ipod|android/i.test(ua)?'Mobile':'Desktop';
    const deviceInfo=[deviceModel,platformVersion,architecture].filter(Boolean).join(' · ')||deviceType;
    const payload={browser,operatingSystem,deviceType,deviceInfo,deviceModel,platformVersion,architecture,
      screenResolution:window.screen?window.screen.width+' × '+window.screen.height+' ('+(window.devicePixelRatio||1)+'x)':'',
      language:(navigator.languages&&navigator.languages.join(', '))||navigator.language||'',
      timezone:(Intl.DateTimeFormat().resolvedOptions().timeZone)||'',
      referrer:document.referrer||'',
      cookiesEnabled:!!navigator.cookieEnabled,
      platform:(uaData&&uaData.platform)||navigator.platform||'',
      hardwareConcurrency:navigator.hardwareConcurrency||0,
      deviceMemory:navigator.deviceMemory||0,
      touchPoints:navigator.maxTouchPoints||0};
    return payload;
  }
}
async function trackVisitor(){
  if(!window.fetch||!navigator)return;
  try{
    const payload=await visitorPayload();
    await fetch(API+'/api/visitors/track',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true});
  }catch(e){}
}
// One record per page load: opening the Developers page is the event, not every
// repaint of it. The server also drops a second record inside two minutes.
let devVisitSent=false;
async function trackDeveloperVisit(){
  if(devVisitSent||!window.fetch||!navigator)return;
  devVisitSent=true;
  try{
    const payload=await visitorPayload();
    await fetch(API+'/api/developers/visit',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true});
  }catch(e){}
}

async function loadVisitors(){
  const root=$('#adminRoot');if(!root)return;
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  root.innerHTML='<div class="card notice">'+L('بجيب الزوار…','Loading visitor records…')+'</div>';
  try{
    const d=await api('/api/admin/visitors',{cache:'no-store'});
    const rows=d.visitors||[],sum=d.summary||{};
    if(!root.isConnected)return;
    const field=(label,value)=>'<div class="visitor-field"><small>'+esc(label)+'</small><b>'+esc(value===null||value===undefined||value===''?'—':String(value))+'</b></div>';
    const when=v=>v?new Date(v).toLocaleString(ar?'ar-EG':'en-US'):'—';
    root.innerHTML=
      '<div class="logs-toolbar"><div><b>'+Number(sum.sessions||rows.length)+'</b> '+L('جلسة زيارة','visitor sessions')+'</div>'+
      '<span class="muted">'+L('النهارده ','today ')+Number(sum.today||0)+' · '+L('من غير حساب ','guests ')+Number(sum.guests||0)+' · '+L('عنوان ','addresses ')+Number(sum.addresses||0)+'</span></div>'+
      '<div class="visitor-list">'+(rows.map(v=>{
        const name=v.account_name||L('زائر من غير حساب','Guest visitor');
        return '<article class="card visitor-card"><div class="visitor-head"><div><span class="eyebrow">'+L('زائر','VISITOR')+' #'+esc(v.id)+'</span><h3>'+esc(name)+'</h3><p class="muted">'+esc(v.device_type||L('جهاز غير معروف','Unknown device'))+' · '+esc(v.browser||L('متصفح غير معروف','Unknown browser'))+'</p></div><span class="badge">'+esc(when(v.last_seen))+'</span></div><div class="visitor-fields">'+
          field(L('عنوان IP','IP address'),v.ip_address)+
          field(L('الحساب','Account'),name)+
          field(L('رقم الموبايل','Phone number'),v.account_phone||L('مفيش، زائر من غير حساب','None, this visitor has no account'))+
          field(L('إيميل جوجل','Google email'),v.google_email)+
          field(L('المتصفح','Browser'),v.browser)+
          field(L('نظام التشغيل','Operating system'),v.operating_system)+
          field(L('نوع الجهاز','Device type'),v.device_type)+
          field(L('موديل الجهاز','Device model'),v.device_model)+
          field(L('إصدار النظام من المتصفح','Platform version'),v.platform_version)+
          field(L('معمارية المعالج','Architecture'),v.architecture)+
          field(L('دقة الشاشة','Screen resolution'),v.screen_resolution)+
          field(L('اللغة','Language'),v.language)+
          field(L('المنطقة الزمنية','Timezone'),v.timezone)+
          field(L('جهة الوصول','Referrer'),v.referrer)+
          field(L('الكوكيز','Cookies enabled'),Number(v.cookies_enabled)?L('مفعّلة','Yes'):L('مقفولة','No'))+
          field(L('المنصة','Platform'),v.platform)+
          field(L('أنوية المعالج','CPU cores'),v.hardware_concurrency)+
          field(L('الذاكرة (جيجا)','Device memory (GB)'),v.device_memory)+
          field(L('نقاط اللمس','Touch points'),v.touch_points)+
          field(L('أول زيارة','First visit'),when(v.first_seen))+
          field(L('آخر زيارة','Last seen'),when(v.last_seen))+
          '<div class="visitor-field"><small>'+esc(L('نص المتصفح الخام','Raw user agent'))+'</small><b style="font-weight:600;word-break:break-word;line-height:1.5">'+esc(v.user_agent||'—')+'</b></div>'+
        '</div></article>';
      }).join('')||'<div class="card empty">'+L('لسه مفيش زيارات متسجلة.','No visitor sessions recorded yet.')+'</div>')+'</div>';
  }catch(err){root.innerHTML='<div class="card notice">'+esc(err.message||'Could not load visitors')+'</div>'}
}

// WhatsApp messages: one number or everyone, with an optional quick-reply
// button. The send runs in the background on the server, spaced out, and this
// page follows it and shows who took the message and who did not.
let waMsgTimer=null;
async function adminWhatsappMessages(){
  const root=$('#adminRoot');if(!root)return;
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  root.innerHTML='<div class="card notice">'+L('بجيب إعدادات الواتساب…','Loading the WhatsApp panel…')+'</div>';
  let d=null;
  try{d=await api('/api/admin/whatsapp/messages',{cache:'no-store'})}catch(e){root.innerHTML='<div class="card notice">'+esc(e.message)+'</div>';return}
  if(!root.isConnected)return;
  const lim=d.limits||{},aud=d.audience||{};
  const status=d.connected
    ? '<span class="badge good">'+L('متصل ','Connected ')+'<span dir="ltr">'+esc(d.phone||'')+'</span></span>'
    : '<span class="badge warn">'+L('الواتساب مش متوصل','WhatsApp is not connected')+'</span>';
  root.innerHTML=
    '<div class="logs-toolbar"><div>'+status+'</div><span class="muted">'+
      L('مسموح ','Allowed ')+Number(lim.leftToday||0)+L(' رسالة النهاردة',' messages left today')+' · '+
      L('أقصى ','max ')+Number(lim.maxPerRun||0)+L(' في المرة',' per send')+' · '+
      L('بين كل رسالة ','gap ')+(Number(lim.delayMs||0)/1000)+L(' ثانية','s')+
    '</span></div>'+
    '<form class="form" id="waForm" onsubmit="waSendMessage(event)">'+
      '<label>'+L('الرسالة','Message')+
        '<textarea id="waMsgText" rows="5" maxlength="900" dir="auto" placeholder="'+L('اكتب الرسالة هنا…','Write the message here…')+'"></textarea>'+
        '<small class="muted" id="waMsgCount" dir="ltr" style="text-align:end">0 / 900</small>'+
      '</label>'+
      '<div class="grid c2">'+
        '<label>'+L('تبعت لمين','Who gets it')+
          '<select id="waAudience" onchange="waAudienceToggle()">'+
            '<option value="one">'+L('رقم واحد','One number')+'</option>'+
            '<option value="all">'+L('كل المسجلين','Everyone registered')+' ('+Number(aud.count||0)+')</option>'+
          '</select>'+
        '</label>'+
        '<label id="waPhoneRow">'+L('رقم الواتساب','WhatsApp number')+phoneRow('waMsg','EG')+'</label>'+
      '</div>'+
      '<div class="grid c2">'+
        '<label>'+L('زرار','Button')+
          '<select id="waButtonKind" onchange="waButtonToggle()">'+
            '<option value="">'+L('من غير زرار','No button')+'</option>'+
            '<option value="reply">'+L('زرار رد سريع','Quick reply button')+'</option>'+
          '</select>'+
        '</label>'+
        '<label id="waButtonLabelRow" style="display:none">'+L('اسم الزرار','Button label')+
          '<input id="waMsgButtonLabel" maxlength="20" dir="auto" placeholder="'+L('مثال: ضيف اقتراحك','For example: ضيف اقتراحك')+'">'+
        '</label>'+
      '</div>'+
      '<label id="waButtonReplyRow" style="display:none">'+L('الرد التلقائي لما حد يدوس الزرار','The reply that goes out when someone taps the button')+
        '<textarea id="waMsgAutoReply" rows="3" maxlength="600" dir="auto" placeholder="'+L('اللي هيتبعتله أول ما يدوس، مثال: اكتب اقتراحك هنا','What they get the moment they tap, for example: اكتب اقتراحك هنا')+'"></textarea>'+
        '<small class="muted">'+L('اختياري. لو سيبته فاضي الزرار مش هيبعت حاجة.','Optional. Leave it empty and a tap sends nothing back.')+'</small>'+
      '</label>'+
      '<div class="notice" id="waMsgNote" hidden></div>'+
      '<div class="actions"><button class="btn primary" type="submit">'+L('ابعت','Send')+'</button></div>'+
    '</form>'+
    '<div id="waJobs"></div>';
  const box=$('#waMsgText');
  if(box){const upd=()=>{const c=$('#waMsgCount');if(c)c.textContent=box.value.length+' / 900'};box.addEventListener('input',upd);upd()}
  renderWaJobs(d.jobs||[],ar);
  if((d.jobs||[]).some(j=>j.status==='running'))startWaPoll();
}
function waAudienceToggle(){
  const sel=$('#waAudience');
  const one=!sel||sel.value!=='all';
  const row=$('#waPhoneRow');if(row)row.style.display=one?'':'none';
}
function waButtonToggle(){
  const sel=$('#waButtonKind');
  const on=!!sel&&!!sel.value;
  const row=$('#waButtonLabelRow');if(row)row.style.display=on?'':'none';
  const reply=$('#waButtonReplyRow');if(reply)reply.style.display=on?'':'none';
  if(on){const i=$('#waMsgButtonLabel');if(i&&!i.value)i.focus()}
}
function renderWaJobs(jobs,ar){
  const L=(a,b)=>ar?a:b;
  const box=$('#waJobs');if(!box)return;
  box.innerHTML=jobs.length?('<h3 style="margin:18px 0 8px">'+L('آخر الرسايل','Recent sends')+'</h3>'+jobs.map(j=>{
    const rows=(j.results||[]).map(r=>'<tr><td dir="ltr">'+esc(String(r.phone).startsWith('+')?r.phone:'+'+r.phone)+'</td><td>'+esc(r.name||'—')+'</td><td>'+(r.ok?'<span class="badge good">'+L('وصلت','sent')+'</span>':'<span class="badge warn">'+esc(r.error||L('فشلت','failed'))+'</span>')+'</td></tr>').join('');
    return '<div class="card" style="margin-bottom:12px"><div class="logs-toolbar"><div><b>'+Number(j.sent)+'</b> '+L('وصلت','sent')+' · <b>'+Number(j.failed)+'</b> '+L('فشلت','failed')+' · '+Number(j.total)+' '+L('إجمالي','total')+'</div><span class="badge">'+esc(j.status==='running'?L('شغال','sending'):L('خلص','done'))+'</span></div>'+
      '<div class="muted" style="margin-bottom:8px">'+esc(String(j.text||'').slice(0,120))+(j.buttonLabel?' · ['+esc(j.buttonLabel)+']':'')+'</div>'+
      '<div class="tablewrap"><table class="table"><thead><tr><th>'+L('الرقم','Number')+'</th><th>'+L('الاسم','Name')+'</th><th>'+L('الحالة','Status')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
  }).join('')):'';
}
function startWaPoll(){
  if(waMsgTimer)return;
  waMsgTimer=setInterval(async()=>{
    if(!document.getElementById('waJobs')){clearInterval(waMsgTimer);waMsgTimer=null;return}
    try{
      const d=await api('/api/admin/whatsapp/messages',{cache:'no-store'});
      renderWaJobs(d.jobs||[],S.lang==='ar');
      if(!(d.jobs||[]).some(j=>j.status==='running')){clearInterval(waMsgTimer);waMsgTimer=null}
    }catch(e){}
  },3000);
}
async function waSendMessage(ev){
  if(ev&&ev.preventDefault)ev.preventDefault();
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  const text=String($('#waMsgText')?.value||'').trim();
  const audience=$('#waAudience')?.value==='all'?'all':'one';
  const phone=phoneFromRow('waMsg');
  const withButton=!!$('#waButtonKind')?.value;
  const buttonLabel=withButton?String($('#waMsgButtonLabel')?.value||'').trim():'';
  const autoReply=withButton?String($('#waMsgAutoReply')?.value||'').trim():'';
  const note=$('#waMsgNote');
  const show=msg=>{if(note){note.hidden=false;note.textContent=msg}};
  if(note)note.hidden=true;
  if(text.length<2)return show(L('اكتب الرسالة الأول.','Write the message first.'));
  if(audience==='one'&&!phone)return show(L('اكتب رقم الموبايل جنب كود الدولة.','Type the number next to its country code.'));
  if(withButton&&!buttonLabel)return show(L('اكتب اسم الزرار، أو اختار "من غير زرار".','Name the button, or choose "No button".'));
  if(audience==='all'){
    const ok=await confirmAction(L('هتبعت لكل المسجلين، رسالة كل شوية. متأكد؟','This sends to everyone, spaced a few seconds apart. Are you sure?'));
    if(!ok)return;
  }
  try{
    await api('/api/admin/whatsapp/messages',{method:'POST',body:JSON.stringify({text,audience,phone,buttonLabel,autoReply})});
    show(L('بدأ الإرسال. تحت هتشوف مين وصلته ومين لأ.','Sending started. Below you can watch who takes it and who does not.'));
    const cur=await api('/api/admin/whatsapp/messages',{cache:'no-store'});
    renderWaJobs(cur.jobs||[],ar);
    startWaPoll();
  }catch(e){show(e.message||L('مش قادر أبعت','Could not send'))}
}

async function loadDeveloperVisits(){
  const root=$('#adminRoot');if(!root)return;
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  root.innerHTML='<div class="card notice">'+L('بجيب زيارات المطورين…','Loading Developers visits…')+'</div>';
  try{
    const d=await api('/api/admin/developer-visits',{cache:'no-store'});
    const rows=d.visits||[],sum=d.summary||{};
    if(!root.isConnected)return;
    const when=v=>v?new Date(v).toLocaleString(ar?'ar-EG':'en-US'):'—';
    const who=v=>v.account_name||v.account_username||(v.account_phone?'+'+String(v.account_phone):'')||L('زائر من غير حساب','Guest visitor');
    root.innerHTML=
      '<div class="logs-toolbar"><div><b>'+Number(sum.visits||rows.length)+'</b> '+L('زيارة','visits')+'</div>'+
      '<span class="muted">'+L('النهارده ','today ')+Number(sum.today||0)+' · '+L('أشخاص ','people ')+Number(sum.people||0)+' · '+L('من غير حساب ','guests ')+Number(sum.guests||0)+'</span></div>'+
      '<div class="card tablewrap"><table class="table admin-table"><thead><tr>'+
        '<th>'+L('مين','Who')+'</th><th>'+L('إمتى','When')+'</th><th class="hide-sm">'+L('الجهاز','Device')+'</th><th class="hide-sm">'+L('المتصفح','Browser')+'</th><th class="hide-sm">'+L('عنوان IP','IP')+'</th>'+
      '</tr></thead><tbody>'+
      (rows.length?rows.map(v=>'<tr>'+
        '<td data-label="'+esc(L('مين','Who'))+'"><b>'+esc(who(v))+'</b>'+(v.account_phone?'<small class="muted" dir="ltr"> '+esc(String(v.account_phone).replace(/^\+/,'').replace(/^/,'+'))+'</small>':'')+(v.account_email?'<small class="muted" dir="ltr"> '+esc(v.account_email)+'</small>':'')+'</td>'+
        '<td class="muted" data-label="'+esc(L('إمتى','When'))+'">'+esc(when(v.created_at))+'</td>'+
        '<td class="hide-sm" data-label="'+esc(L('الجهاز','Device'))+'">'+esc(v.device_type||'—')+'<small class="muted"> '+esc(v.device_info||'')+'</small></td>'+
        '<td class="hide-sm" data-label="'+esc(L('المتصفح','Browser'))+'">'+esc(v.browser||'—')+'<small class="muted"> '+esc(v.operating_system||'')+'</small></td>'+
        '<td class="hide-sm" dir="ltr" data-label="IP">'+esc(v.ip_address||'—')+'</td>'+
        '<td><button class="btn ghost" onclick="deleteDeveloperVisit('+Number(v.id)+')">'+L('حذف','Delete')+'</button></td>'+
      '</tr>').join(''):'<tr><td colspan="5">'+L('لسه محدش فتح صفحة المطورين.','Nobody has opened the Developers page yet.')+'</td></tr>')+
      '</tbody></table></div>';
  }catch(err){root.innerHTML='<div class="card notice">'+esc(err.message||L('مش قادر أجيب الزيارات','Could not load the visits'))+'</div>'}
}
async function deleteDeveloperVisit(id){
  if(!await confirmAction('Delete this visit record?'))return;
  try{await api('/api/admin/developer-visits/'+id,{method:'DELETE'});loadDeveloperVisits();toast('Deleted ✓')}catch(e){toast(e.message)}
}

async function adminReports(){
  const r=$('#adminRoot');if(!r)return;
  const ar=S.lang==='ar';
  try{
    const d=await api('/api/admin/reports',{cache:'no-store'});
    const rows=d.reports||[];
    const badge=st=>'<span class="badge '+(st==='RESOLVED'?'good':st==='IN_PROGRESS'?'warn':'')+'">'+esc(String(st||'OPEN').replace('_',' '))+'</span>';
    r.innerHTML='<div class="admin-summary"><b>'+rows.length+'</b> <span class="muted">'+(ar?'بلاغات':'reports')+'</span></div>'+
      (rows.length?rows.map(x=>'<article class="card report-admin-card"><div class="report-admin-head"><div><b>'+esc(x.reporter_name||'—')+'</b><small class="muted">'+esc(adminDate(x.created_at))+' · '+esc(x.reporter_role||'')+'</small></div>'+badge(x.status)+'</div><p class="report-admin-body">'+esc(x.description||'')+'</p>'+((x.files&&x.files.length)?'<div class="report-files">'+x.files.map(f=>'<a class="btn ghost" href="'+API+'/api/admin/reports/'+Number(x.id)+'/files/'+Number(f.id)+'" target="_blank" rel="noopener">↗ '+esc(f.filename)+' <small>'+Math.max(1,Math.round(Number(f.size_bytes||0)/1024))+' KB</small></a>').join('')+'</div>':'')+'<div class="actions-row"><button class="btn ghost" onclick="setReportStatus('+Number(x.id)+',\'OPEN\')">'+(ar?'مفتوح':'Open')+'</button><button class="btn ghost" onclick="setReportStatus('+Number(x.id)+',\'IN_PROGRESS\')">'+(ar?'قيد المعالجة':'In progress')+'</button><button class="btn primary" onclick="setReportStatus('+Number(x.id)+',\'RESOLVED\')">'+(ar?'تم الحل':'Resolved')+'</button><button class="btn danger" onclick="deleteReport('+Number(x.id)+')">'+(ar?'حذف':'Delete')+'</button></div></article>').join(''):'<div class="card empty">'+(ar?'لا توجد بلاغات حتى الآن.':'No reports yet.')+'</div>');
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load reports')+'</div>'}
}
async function deleteReport(id){
  if(Number(S.me?.is_super_admin)!==1)return toast('Only Super Admin can delete reports');
  const ar=S.lang==='ar';
  if(!await confirmAction(ar?'حذف البلاغ ده نهائيًا مع مرفقاته؟ مفيش رجوع بعد كده.':'Permanently delete this report and its attachments? This cannot be undone.',{title:ar?'حذف البلاغ':'Delete report',confirmText:ar?'حذف':'Delete',cancelText:ar?'إلغاء':'Cancel'}))return;
  try{
    await api('/api/admin/reports/'+Number(id),{method:'DELETE'});
    toast(ar?'تم حذف البلاغ ✓':'Report deleted ✓');
    adminReports();
  }catch(e){toast(e.message||'Could not delete the report')}
}
async function setReportStatus(id,status){
  const ar=S.lang==='ar';
  try{await api('/api/admin/reports/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});toast(ar?'تم تحديث البلاغ ✓':'Report updated ✓');adminReports()}catch(e){toast(e.message||'Could not update the report')}
}
// Suggestions arrive from the Suggestions page. Same shape as the reports list:
// who sent it, when, what they wrote, and three buttons to move it along.
async function adminSuggestions(){
  const r=$('#adminRoot');if(!r)return;
  const ar=S.lang==='ar';
  const badge=(label,tone)=>'<span class="badge '+(tone||'')+'">'+esc(label)+'</span>';
  try{
    const d=await api('/api/admin/suggestions',{cache:'no-store'});
    const rows=d.suggestions||[];
    const tone=st=>{const v=String(st||'OPEN').toUpperCase();return v==='DONE'?'good':(v==='REVIEWED'?'warn':'')};
    r.innerHTML='<div class="admin-summary"><b>'+rows.length+'</b> <span class="muted">'+(ar?'اقتراح':'suggestions')+'</span></div>'+
      (rows.length?rows.map(x=>'<article class="card report-admin-card suggestion-admin-card"><div class="report-admin-head"><div><b>'+esc(x.author_name||'—')+'</b><small class="muted"> '+esc(adminDate(x.created_at))+(x.author_role?' · '+esc(x.author_role):'')+'</small></div>'+badge(suggestionStateLabel(x.status,ar),tone(x.status))+'</div><p class="report-admin-body" dir="auto">'+esc(x.body||'')+'</p><div class="actions-row"><button class="btn ghost" onclick="setSuggestionStatus('+Number(x.id)+',\'OPEN\')">'+(ar?'جديد':'New')+'</button><button class="btn ghost" onclick="setSuggestionStatus('+Number(x.id)+',\'REVIEWED\')">'+(ar?'اتشاف':'Seen')+'</button><button class="btn primary" onclick="setSuggestionStatus('+Number(x.id)+',\'DONE\')">'+(ar?'تم':'Done')+'</button><button class="btn danger" onclick="deleteSuggestion('+Number(x.id)+')">'+(ar?'حذف':'Delete')+'</button></div></article>').join(''):'<div class="card empty">'+(ar?'مفيش اقتراحات لسه.':'No suggestions yet.')+'</div>');
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||(ar?'مش قادر أجيب الاقتراحات':'Could not load suggestions'))+'</div>'}
}
async function setSuggestionStatus(id,status){
  const ar=S.lang==='ar';
  try{await api('/api/admin/suggestions/'+Number(id),{method:'PATCH',body:JSON.stringify({status})});toast(ar?'تم تحديث الاقتراح ✓':'Suggestion updated ✓');adminSuggestions()}catch(e){toast(e.message||'Could not update the suggestion')}
}
async function deleteSuggestion(id){
  const ar=S.lang==='ar';
  const ok=await confirmAction(ar?'تحذف الاقتراح ده؟':'Delete this suggestion?',{title:ar?'حذف':'Delete',confirmText:ar?'حذف':'Delete'});
  if(!ok)return;
  try{await api('/api/admin/suggestions/'+Number(id),{method:'DELETE'});toast(ar?'تم الحذف':'Suggestion deleted');adminSuggestions()}catch(e){toast(e.message||'Could not delete the suggestion')}
}
async function adminWhatsapp(){
  const r=$('#adminRoot');if(!r)return;
  try{
    const d=await api('/api/admin/whatsapp');
    const st=d.whatsapp||d.status||d||{};
    const provider=String(st.provider||'stub');
    const connected=!!(st.connected||st.ready||st.isConnected);
    const paired=!!st.paired;
    const note=String(st.note||st.lastError||'');
    const stateLabel=connected?'Connected':(paired?'Paired, reconnecting':'Not connected');
    r.innerHTML='<div class="grid c2">'+
      '<article class="card"><div class="head"><h3>Sender</h3><span class="badge '+(connected?'live':'waiting')+'">'+esc(stateLabel)+'</span></div>'+
      '<p class="muted">Provider: <b>'+esc(provider)+'</b></p>'+
      '<p class="muted">Number: <b dir="ltr">'+esc(st.phone||'—')+'</b></p>'+
      (note?'<p class="muted">'+esc(note)+'</p>':'')+
      (provider==='stub'?'<div class="card notice">This provider only writes codes to the server log, nothing is sent to WhatsApp. Set WHATSAPP_PROVIDER=baileys and WHATSAPP_PHONE in .env to send for real.</div>':'')+
      '<div class="actions-row"><button class="btn ghost" onclick="adminWhatsapp()">Refresh</button></div></article>'+
      '<article class="card"><div class="head"><h3>Pair a number</h3></div><p class="muted">Pairing is done once. Scan a QR code from WhatsApp, or ask for a pairing code to type.</p>'+
      '<div class="actions-row"><button class="btn primary" onclick="adminPairQr()">Show QR code</button><button class="btn ghost" onclick="adminPairWhatsapp()">Use a pairing code</button></div></article>'+
    '</div>';
  }catch(err){r.innerHTML='<div class="card notice">'+esc(err.message||'Could not load the sender')+'</div>'}
}
async function adminPairQr(){
  // The first QR only exists a moment after the socket starts, so the dialog
  // opens with a live "preparing" panel and polls until the code is ready.
  // That is what made it look empty the first time it was opened.
  clearInterval(window.b4QrPoll);clearInterval(window.b4QrRefresh);
  const ar=S.lang==='ar';
  const shell=(inner)=>'<div class="modalhead"><h2>'+(ar?'ربط واتساب':'Pair WhatsApp')+'</h2><button class="close" onclick="b4Close()">×</button></div>'+inner;
  const actions='<div class="actions-row"><button class="btn ghost" onclick="adminPairQr()">'+(ar?'تحديث':'Refresh')+'</button><button class="btn ghost" onclick="adminPairWhatsapp()">'+(ar?'استخدم كود الربط بدلًا من كده':'Use a pairing code instead')+'</button><button class="btn primary" onclick="b4Close();adminWhatsapp()">'+(ar?'تم':'Done')+'</button></div>';
  const closed=()=>{const back=document.getElementById('back');return !back||!back.classList.contains('show')};
  const stop=()=>{clearInterval(window.b4QrPoll);clearInterval(window.b4QrRefresh);window.b4QrPoll=null;window.b4QrRefresh=null};
  const pendingHtml=()=>'<div class="pair-qr-wrap"><div class="pair-qr-spin" aria-hidden="true"></div></div>'+
    '<p class="muted">'+(ar?'بجهز كود QR من واتساب… أول مرة ممكن تاخد كام ثانية.':'Getting a QR code from WhatsApp… the first time can take a few seconds.')+'</p>';
  const qrHtml=(qr)=>'<h3 class="pair-code-title">'+(ar?'امسح الكود ده':'Scan this code')+'</h3>'+
    '<div class="pair-qr-wrap"><img class="pair-qr" id="pairQrImg" src="'+esc(qr)+'" alt="'+(ar?'كود QR لربط واتساب':'WhatsApp pairing QR code')+'"></div>'+
    '<ol class="muted pair-steps"><li>'+(ar?'افتح واتساب على الرقم اللي عايز تربطه.':'Open WhatsApp on the number you want to link.')+'</li><li>'+(ar?'الإعدادات ← الأجهزة المرتبطة ← ربط جهاز.':'Settings → Linked devices → Link a device.')+'</li><li>'+(ar?'وجّه كاميرا الموبايل على الكود اللي فوق.':'Point the phone camera at the code above.')+'</li></ol>'+
    '<p class="muted">'+(ar?'الكود بيتجدد لوحده. لو وقف، دوس تحديث.':'The code refreshes by itself. If it stops working, press Refresh.')+'</p>';
  const notice=(html)=>'<div class="card notice">'+html+'</div>'+actions;

  modal(shell('<div id="qrLive">'+pendingHtml()+'</div>'+actions));
  const live=()=>document.getElementById('qrLive');
  const poll=async()=>{
    if(closed())return stop();
    const box=live();if(!box)return stop();
    try{
      const d=await api('/api/admin/whatsapp/qr',{cache:'no-store'});
      if(closed())return stop();
      if(d.ok&&d.qr){
        box.innerHTML=qrHtml(d.qr);
        clearInterval(window.b4QrPoll);window.b4QrPoll=null;
        // Keep the code fresh while the dialog stays open.
        window.b4QrRefresh=setInterval(async()=>{
          if(closed())return stop();
          try{
            const r=await api('/api/admin/whatsapp/qr',{cache:'no-store'});
            if(closed())return stop();
            if(r.ok&&r.qr){const img=document.getElementById('pairQrImg');if(img&&img.getAttribute('src')!==r.qr)img.setAttribute('src',r.qr)}
            else if(r.alreadyConnected||r.whatsapp?.connected){stop();box.innerHTML=notice(ar?'الرقم ده اتوصل بالفعل.':'This number is now connected.')}
          }catch{}
        },12000);
        return;
      }
      if(d.alreadyConnected||d.whatsapp?.connected){
        stop();
        box.innerHTML=notice(ar?'الرقم ده متصل بالفعل. مفيش حاجة تمسحها.':'This number is already connected. There is nothing to scan.');
        return;
      }
      if(d.error&&!d.pending){
        stop();
        box.innerHTML=notice(esc(d.error||(ar?'مش قادر أجيب كود QR':'Could not get a QR code')))+
          '<p class="muted">'+(ar?'اتأكد إن WHATSAPP_PROVIDER=baileys و WHATSAPP_PHONE متظبطين في .env، وبص على لوج السيرفر تعرف السبب.':'Check that WHATSAPP_PROVIDER=baileys and WHATSAPP_PHONE are set in .env, then read the server log for the reason.')+'</p>';
        return;
      }
      const p=box.querySelector('.pair-qr-wrap');if(!p)box.innerHTML=pendingHtml();
    }catch(e){stop();const b=live();if(b)b.innerHTML=notice(esc(e.message||(ar?'مش قادر أجيب كود QR':'Could not get the QR code')))}
  };
  poll();
  window.b4QrPoll=setInterval(poll,1500);
}
async function adminPairWhatsapp(force){
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  try{
    const d=await api('/api/admin/whatsapp/pair',{method:'POST',body:JSON.stringify({force:!!force})});
    const st=d.whatsapp||{};
    const raw=String(d.pairingCode||'').trim();
    const pretty=raw.length===8?raw.slice(0,4)+'-'+raw.slice(4):raw;
    let body='';
    if(d.ok&&raw){
      const left=Math.max(0,Math.round(Number(st.pairingCodeExpiresInMs||60000)/1000));
      body='<h3 class="pair-code-title">'+L('كود الربط','Pairing code')+'</h3>'+
        '<div class="pair-code" dir="ltr">'+esc(pretty)+'</div>'+
        '<p class="muted" id="pairCodeLeft">'+L('الكود شغال لمدة '+left+' ثانية.','The code works for '+left+' seconds.')+'</p>'+
        '<div class="actions-row"><button class="btn ghost" onclick="navigator.clipboard?.writeText(\''+esc(raw)+'\').then(()=>toast(\'Copied ✓\'))">'+L('انسخ الكود','Copy code')+'</button><button class="btn ghost" onclick="adminPairWhatsapp(true)">'+L('كود جديد','New code')+'</button><button class="btn ghost" onclick="adminPairQr()">'+L('استخدم QR بدلًا منه','Use a QR code instead')+'</button></div>'+
        '<ol class="muted pair-steps">'+
          '<li>'+L('افتح واتساب على الرقم <b dir="ltr">'+esc(st.phone||'')+'</b> — الكود بيتكتب على الموبايل اللي شايل الرقم ده، مش على أي موبايل تاني.','Open WhatsApp on <b dir="ltr">'+esc(st.phone||'the number')+'</b> — the code goes on the phone that holds that number, not on any other phone.')+'</li>'+
          '<li>'+L('الإعدادات ← الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف.','Settings → Linked devices → Link a device → Link with phone number.')+'</li>'+
          '<li>'+L('اكتب الكود. صلّح الشاشة دي الأول وبعدين دوس على الزرار، لأن الكود بيبدأ العد من أول ما يظهر.','Type the code. Open that screen first, then press the button: the countdown starts the moment the code appears.')+'</li>'+
        '</ol>';
      if(!window.b4PairTimer){
        window.b4PairTimer=setInterval(()=>{
          const el=document.getElementById('pairCodeLeft');
          if(!el){clearInterval(window.b4PairTimer);window.b4PairTimer=null;return}
          const m=String(el.textContent).match(/(\d+)/);
          const n=m?Number(m[1])-1:0;
          if(n<=0){el.textContent=L('الكود ده انتهى. دوس "كود جديد".','This code has expired. Press "New code".');clearInterval(window.b4PairTimer);window.b4PairTimer=null;return}
          el.textContent=L('الكود شغال لمدة '+n+' ثانية.','The code works for '+n+' seconds.');
        },1000);
      }
    }else if(d.ok){
      body='<p class="muted">'+esc(st.note||L('الرقم ده متوصل بالفعل.','This number is already paired.'))+'</p>';
    }else{
      body='<div class="card notice">'+esc(d.error||st.lastError||L('مش قادر أبدأ الربط','Could not start pairing'))+'</div>';
    }
    modal('<div class="modalhead"><h2>'+L('ربط واتساب','Pair WhatsApp')+'</h2><button class="close" onclick="b4Close()">×</button></div>'+body+'<div class="actions-row"><button class="btn primary" onclick="b4Close();adminWhatsapp()">'+L('تم','Done')+'</button></div>');
  }catch(e){toast(e.message||L('مش قادر أبدأ الربط','Could not start pairing'))}
}
async function loadRoles(){
  const r=$('#adminRoot');
  try{
    const d=await api('/api/admin/users');S.users=d.users||[];
    r.innerHTML='<div class="grid c2">'+S.users.map(u=>{
      const linked=u.role==='TEACHER'?(u.teacher_code||'Not linked'):(u.student_code||'Not linked');
      const options='<option value="STUDENT" '+(u.role==='STUDENT'?'selected':'')+'>STUDENT</option><option value="TEACHER" '+(u.role==='TEACHER'?'selected':'')+'>TEACHER</option>';
      const systemBadge=Number(u.is_super_admin)===1?'<span class="badge super-badge">SUPER ADMIN • SYSTEM</span>':'';
      const roleBadge='<span class="badge">'+esc(roleLabel(u.role))+'</span>';
      const linkAction=Number(u.is_super_admin)===1?'<button class="btn ghost" onclick="identityEdit('+u.id+')">Set class identity</button>':'<label>Account role<select onchange="changeRole('+u.id+',this.value)">'+options+'</select></label>';
      return '<div class="card role-card"><div class="head"><div><b>'+esc(u.display_name)+'</b><p class="muted">'+esc(u.official_name||'')+'</p></div><div class="badges">'+systemBadge+roleBadge+'</div></div><div class="role-meta"><span><small>Class identity</small><b>'+esc(linked)+'</b></span><span><small>System access</small><b>'+ (Number(u.is_super_admin)===1?'Super Admin':'Standard') +'</b></span></div>'+ (Number(u.is_super_admin)===1?'<div class="notice">Super Admin is not a role. This account keeps its Student/Teacher class identity while having full system access.</div>':'')+linkAction+'</div>';
    }).join('')+'</div>';
  }catch(e){r.innerHTML='<div class="card notice">'+esc(e.message)+'</div>'}
}
async function loadPermissions(){
  const r=$('#adminRoot');
  if(!r||!r.isConnected)return;
  try{
    const d=await api('/api/admin/users');S.users=d.users||[];
    if(!r.isConnected||S.view!=='admin:permissions')return;
    const signature=JSON.stringify(S.users.map(u=>({id:u.id,name:u.display_name,official:u.official_name,role:u.role,super:Number(u.is_super_admin),student:u.student_code,teacher:u.teacher_code,permissions:[...(u.direct_permissions||[])].sort()})));
    if(window.permissionsRenderedRoot===r&&window.permissionsRenderedSignature===signature)return;
    window.permissionsRenderedRoot=r;
    window.permissionsRenderedSignature=signature;
    const html='<div class="grid c2">'+S.users.map(u=>{
      const superAdmin=Number(u.is_super_admin)===1, administrator=(u.direct_permissions||[]).includes('ADMINISTRATOR');
      return '<div class="card permission-user" data-user-id="'+u.id+'"><div class="head"><div><b>'+esc(u.display_name)+'</b><p class="muted identity-line">'+((u.student_code||u.teacher_code)?'<span class="identity-code">'+esc(u.student_code||u.teacher_code)+'</span>':'')+' <span>'+esc(u.role)+'</span></p></div><span class="badge">'+(superAdmin?'SUPER ADMIN':(administrator?'ADMINISTRATOR':((u.direct_permissions||[]).length||0)+' direct'))+'</span></div><div class="permission-grid">'+PERMS.map(p=>'<label class="permission-tile '+(((u.direct_permissions||[]).includes(p[0])||superAdmin)?'is-on':'')+'"><input type="checkbox" class="permission-checkbox" data-perm="'+p[0]+'" '+(((u.direct_permissions||[]).includes(p[0])||superAdmin)?'checked':'')+' '+(superAdmin?'disabled':'')+'><span>'+p[1]+'</span></label>').join('')+'</div>'+(superAdmin?'<div class="notice">Super Admin has every permission automatically.</div>':'<button class="btn primary" onclick="savePermissions('+u.id+')">Save permissions</button>')+'</div>';
    }).join('')+'</div>';
    /* Morph existing cards in place instead of replacing the entire permission panel;
       this avoids animation/reflow flicker during live updates. */
    morphHtml(r,html);
    const sbtn=$('#settingsBtn');if(sbtn)sbtn.classList.toggle('active',S.view==='settings');
  }catch(e){if(r.isConnected)morphHtml(r,'<div class="card notice">'+esc(e.message)+'</div>')}
}
function identityEdit(id){
  const u=S.users.find(x=>Number(x.id)===Number(id))||{};
  const studentOpts='<option value="">Choose student</option>'+S.students.map(x=>'<option value="'+x.id+'" '+(Number(x.id)===Number(u.student_id)?'selected':'')+'>'+esc(x.display_name)+' • '+esc(x.student_code||'')+'</option>').join('');
  const teacherOpts='<option value="">Choose teacher</option>'+S.teachers.map(x=>'<option value="'+x.id+'" '+(Number(x.id)===Number(u.teacher_id)?'selected':'')+'>'+esc(x.display_name)+' • '+esc(x.teacher_code||'')+'</option>').join('');
  modal('<div class="modalhead"><h2>Class identity</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="saveIdentity(event,'+id+')"><label>Identity type<select id="identityType" onchange="document.querySelectorAll(\'.identity-select\').forEach(x=>x.hidden=x.dataset.type!==this.value)"><option value="STUDENT" '+(u.student_id?'selected':'')+'>Student</option><option value="TEACHER" '+(u.teacher_id?'selected':'')+'>Teacher</option><option value="NONE" '+(!u.student_id&&!u.teacher_id?'selected':'')+'>No class identity</option></select></label><select id="studentIdentity" class="identity-select" data-type="STUDENT" '+(u.student_id?'':'hidden')+'>'+studentOpts+'</select><select id="teacherIdentity" class="identity-select" data-type="TEACHER" '+(u.teacher_id?'':'hidden')+'>'+teacherOpts+'</select><button class="btn primary">Save identity</button></form>')
}
async function saveIdentity(e,id){
  e.preventDefault();
  const type=$('#identityType').value, identityId=type==='STUDENT'?Number($('#studentIdentity').value):type==='TEACHER'?Number($('#teacherIdentity').value):null;
  try{await api('/api/admin/users/'+id+'/identity',{method:'PATCH',body:JSON.stringify({type,identityId})});close();await loadMe();await loadRoles();toast('Class identity updated ✓')}catch(e){toast(e.message)}
}
async function changeRole(id,role){
  const user=S.users.find(u=>Number(u.id)===Number(id));if(!user)return;
  if(role==='TEACHER'){
    const opts=S.teachers.map(x=>'<option value="'+x.id+'" '+(Number(x.id)===Number(user.teacher_id)?'selected':'')+'>'+esc(x.display_name)+' • '+esc(x.teacher_code||'')+'</option>').join('');
    modal('<div class="modalhead"><h2>Link Teacher Profile</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="saveRoleLink(event,'+id+',\'TEACHER\')"><p class="muted">Choose the teacher profile this account represents.</p><select id="roleLink">'+opts+'</select><button class="btn primary">Save Teacher role</button></form>');
  }else{
    const opts=S.students.map(x=>'<option value="'+x.id+'" '+(Number(x.id)===Number(user.student_id)?'selected':'')+'>'+esc(x.display_name)+' • '+esc(x.student_code||'')+'</option>').join('');
    modal('<div class="modalhead"><h2>Link Student Profile</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="saveRoleLink(event,'+id+',\'STUDENT\')"><p class="muted">Choose the student profile this account represents.</p><select id="roleLink">'+opts+'</select><button class="btn primary">Save Student role</button></form>');
  }
}
async function saveRoleLink(e,id,role){
  e.preventDefault();
  const linkId=Number($('#roleLink').value);
  try{
    const body=role==='TEACHER'?{role,teacherId:linkId}:{role,studentId:linkId};
    await api('/api/admin/users/'+id+'/role',{method:'PATCH',body:JSON.stringify(body)});
    close();await loadMe();await loadRoles();toast('Role and profile link updated ✓');
  }catch(e){toast(e.message)}
}
async function savePermissions(id){try{const card=[...document.querySelectorAll('.permission-user')].find(x=>x.dataset.userId===String(id));const codes=card?[...card.querySelectorAll('[data-perm]:checked')].map(x=>x.dataset.perm):[];await api('/api/admin/users/'+id+'/permissions',{method:'PUT',body:JSON.stringify({permissionCodes:codes})});window.permissionsRenderedSignature=null;toast('Permissions saved ✓');loadPermissions()}catch(e){toast(e.message)}}
function adminDate(v){
  if(!v)return '—';
  const d=new Date(v);
  if(isNaN(d))return '—';
  const locale=S.lang==='ar'?'ar-EG-u-nu-latn':'en-GB';
  return d.toLocaleString(locale,{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
}
function adminEmpty(text){return '<div class="card empty">'+esc(text)+'</div>'}
async function loadAccounts(options={}){
  const r=$('#adminRoot');
  if(!r)return;
  const ar=S.lang==='ar';
  if(!isAdminAccount()){r.innerHTML=adminEmpty(ar?'الصفحة دي للمشرفين بس.':'This page is for admins only.');return}
  const badge=(label,tone)=>'<span class="acct-badge '+tone+'">'+label+'</span>';
  const statusText=value=>{
    const v=String(value||'').toUpperCase();
    if(v==='ACTIVE')return ar?'نشط':'Active';
    if(v==='SUSPENDED')return ar?'موقوف':'Suspended';
    return value||'—';
  };
  // Role and status are two different columns now, so the role says what the
  // account is (User / Admin), not whether it is active.
  const roleText=value=>{
    const v=String(value||'').toUpperCase();
    if(v==='ADMIN')return ar?'مشرف':'Admin';
    if(v==='TAKER')return ar?'طالب':'Student';
    return ar?'مستخدم':'User';
  };
  try{
    const d=await api('/api/admin/accounts');
    const accounts=d.accounts||[];
    S.accounts=accounts;
    const head=(ar?'الحساب':'Account');
    r.innerHTML='<div class="admin-summary"><b>'+accounts.length+'</b> <span class="muted">'+(ar?'حساب':'accounts')+'</span></div>'+
      '<div class="card tablewrap"><table class="table admin-table admin-accounts"><thead><tr>'
      +'<th>'+head+'</th>'
      +'<th class="hide-sm">'+(ar?'الموبايل':'Phone')+'</th>'
      +'<th>'+(ar?'الدور':'Role')+'</th>'
      +'<th class="hide-sm">'+(ar?'الحالة':'Status')+'</th>'
      +'<th class="hide-sm">'+(ar?'تاريخ التسجيل':'Joined')+'</th><th></th></tr></thead><tbody>'+
      (accounts.length?accounts.map(a=>{
        const mail=a.email
          ?'<div class="acc-mail"><span dir="ltr">'+esc(a.email)+'</span>'
            +(Number(a.email_verified)===1||Number(a.google_verified)===1||a.google_email?badge(ar?'موثّق':'Verified','ok'):badge(ar?'غير موثّق':'Not Verified','warn'))+'</div>'
          :'<div class="acc-mail"><span class="muted">'+(ar?'مفيش إيميل':'No email')+'</span></div>';
        return '<tr>'
          +'<td class="acc-main" data-label="'+esc(head)+'"><b>'+esc(a.display_name||a.username||'Unnamed')+'</b>'
            +'<small class="muted"> '+(a.username?'@'+esc(a.username):(ar?'من غير يوزر':'no username'))+'</small>'
            +mail+'</td>'
          +'<td dir="ltr" class="hide-sm" data-label="'+esc(ar?'الموبايل':'Phone')+'">'+esc(a.phone||'—')+'</td>'
          +'<td data-label="'+esc(ar?'الدور':'Role')+'"><span class="badge '+(Number(a.is_super_admin)===1||String(a.role)==='ADMIN'?'good':'')+'">'+esc(Number(a.is_super_admin)===1?'ADMIN':roleText(a.role||'CREATOR'))+'</span></td>'
          +'<td class="hide-sm" data-label="'+esc(ar?'الحالة':'Status')+'">'+esc(statusText(a.status))+'</td>'
          +'<td class="muted hide-sm" data-label="'+esc(ar?'تاريخ التسجيل':'Joined')+'">'+esc(adminDate(a.created_at))+'</td>'
          +'<td class="admin-row-actions"><button class="btn ghost" onclick="resetAccount('+Number(a.id)+')">'+(ar?'تغيير كلمة السر':'Reset password')+'</button>'
          +'<button class="btn ghost" onclick="endSession('+Number(a.id)+')">'+(ar?'إنهاء الجلسة':'End session')+'</button>'
          +'<button class="btn danger" onclick="deleteAccount('+Number(a.id)+')">'+(ar?'حذف':'Delete')+'</button></td></tr>';
      }).join(''):'<tr><td colspan="6">'+(ar?'مفيش حسابات لسه.':'No accounts yet.')+'</td></tr>')+
      '</tbody></table></div>';
  }catch(e){r.innerHTML='<div class="card notice">'+esc(e.message||(ar?'مش عرفنا نجيب الحسابات':'Could not load accounts'))+'</div>'}
}
async function deleteAccount(id){
  if(!await confirmAction('Delete this account permanently?'))return;
  try{await api('/api/admin/accounts/'+id,{method:'DELETE'});await loadData();loadAccounts();toast('Account deleted ✓')}catch(e){toast(e.message)}
}
function resetAccount(id){
  const account=(S.accounts||[]).find(x=>Number(x.id)===Number(id));
  const title=account?.display_name||'this account';
  modal('<div class="account-password-modal"><div class="modalhead"><div><span class="eyebrow">ACCOUNT SECURITY</span><h2>Reset Password</h2></div><button class="close" onclick="b4Close()">×</button></div><p class="muted">Set a new password for <b>'+esc(title)+'</b>. The old password will stop working immediately.</p><form class="form" onsubmit="submitAccountPassword(event,'+Number(id)+')"><label>New Password<input id="accountResetPassword" type="password" minlength="8" autocomplete="new-password" placeholder="Enter a new password" required></label><label>Confirm Password<input id="accountResetConfirm" type="password" minlength="8" autocomplete="new-password" placeholder="Confirm the new password" required></label><div class="password-reset-hint">Minimum 8 characters</div><div class="account-password-actions"><button type="button" class="btn ghost" onclick="b4Close()">Cancel</button><button type="submit" class="btn primary" id="accountResetSubmit">Change Password</button></div></form></div>');
  setTimeout(()=>$('#accountResetPassword')?.focus(),120);
}
async function submitAccountPassword(e,id){
  e.preventDefault();
  const password=String($('#accountResetPassword')?.value||''),confirm=String($('#accountResetConfirm')?.value||'');
  if(password.length<8)return toast('Password must be at least 8 characters');
  if(password!==confirm)return toast('Passwords do not match');
  const btn=e.submitter||$('#accountResetSubmit');
  if(btn){btn.disabled=true;btn.textContent='Changing…'}
  try{await api('/api/admin/accounts/'+id+'/reset-password',{method:'POST',body:JSON.stringify({newPassword:password})});close();await loadAccounts();toast('Password changed successfully ✓')}
  catch(e){toast(e.message||'Could not change password');if(btn){btn.disabled=false;btn.textContent='Change Password'}}
}
async function endSession(id){try{await api('/api/admin/accounts/'+id+'/end-session',{method:'POST'});toast('Session ended ✓')}catch(e){toast(e.message)}}



















function logTime(value){
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return String(value||'');
  return d.toLocaleString('en-US',{timeZone:'Africa/Cairo',day:'2-digit',month:'2-digit',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).replace(',',' •');
}
function parseLogDetails(value){
  if(value&&typeof value==='object')return value;
  try{const d=JSON.parse(value||'null');return d&&typeof d==='object'?d:{message:String(value||'')};}catch{return value?{message:String(value)}:{}}
}
function logIcon(x){
  return x.kind==='security'?icon('key'):/DELETE|REMOVED|FAILED|DENIED/i.test(x.action||'')?'✕':/CREATE|ADD|ACTIV/i.test(x.action||'')?'＋':/UPDATE|EDIT|CHANGED/i.test(x.action||'')?'✦':'•';
}
function logKey(x){return String(x.kind||'activity')+':'+String(x.id||'')}
function logRowHTML(x){
  const details=parseLogDetails(x.details);
  const summary=details.message_content?String(details.message_content).slice(0,120):details.message?String(details.message).slice(0,120):'';
  const key=esc(logKey(x));
  return '<article class="log-row log-row-clickable" role="button" tabindex="0" data-log-key="'+key+'" onclick="openLogDetailsByKey(\''+key+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();openLogDetailsByKey(\''+key+'\')}"><span class="log-icon">'+logIcon(x)+'</span><div class="grow"><div class="log-top"><b>'+esc(x.action||'EVENT')+'</b><span class="log-kind '+esc(x.kind||'activity')+'">'+esc(x.kind||'activity')+'</span></div><small class="muted"><span class="log-actor" dir="auto">'+esc(x.actor_name||'System')+'</span> · <span class="log-time" dir="ltr">'+esc(logTime(x.created_at))+'</span></small>'+(summary?'<div class="log-detail">'+esc(summary)+'</div>':'')+'</div><span class="log-open">›</span></article>';
}
function openLogDetailsByKey(key){
  const x=(window.__b4LogRows||[]).find(v=>logKey(v)===String(key));
  if(!x)return;
  const d=parseLogDetails(x.details);
  const isDeleted=/MESSAGE_DELETED/i.test(x.action||'');
  const field=(label,value)=>'<div class="log-detail-field"><small>'+esc(label)+'</small><b>'+esc(value===null||value===undefined||value===''?'—':String(value))+'</b></div>';
  const ownerName=d.message_owner_name??d.message_owner??'—';
  const ownerId=d.message_owner_id??d.message_owner_user_id??'—';
  const messageDate=d.message_created_at??d.created_at;
  const deletedBy=d.deleted_by_name??d.deleted_by??x.actor_name??'—';
  const deletedById=d.deleted_by_id??d.deleted_by_user_id??x.actor_user_id??'—';
  const deletionType=d.deletion_type??d.delete_type??'—';
  let body='<div class="log-detail-grid">';
  body+=field('Action',x.action||'EVENT');
  body+=field('Log actor',x.actor_name||'System');
  body+=field('Actor ID',x.actor_user_id||'—');
  body+=field('Date',logTime(x.created_at));
  body+=field('Log type',x.kind||'activity');
  body+=field('Entity type',x.entity_type||'—');
  body+=field('Entity ID',x.entity_id||'—');
  if(isDeleted){
    body+=field('Message owner',ownerName)+field('Message owner ID',ownerId)+field('Message date',messageDate?logTime(messageDate):'—')+field('Deleted by',deletedBy)+field('Deleted by ID',deletedById)+field('Deletion type',deletionType);
    body+='<div class="log-detail-content"><small>Message content</small><div>'+esc(d.message_content??d.message??'—')+'</div></div>';
  }
  const hidden=['message_owner_name','message_owner','message_owner_id','message_owner_user_id','message_created_at','created_at','deleted_by_name','deleted_by','deleted_by_id','deleted_by_user_id','deletion_type','delete_type','message_content','message'];
  const extra=Object.entries(d).filter(([k])=>!hidden.includes(k));
  if(extra.length)body+='<div class="log-detail-content"><small>Additional details</small><div>'+extra.map(([k,v])=>'<b>'+esc(k.replaceAll('_',' '))+'</b>: '+esc(typeof v==='object'?JSON.stringify(v):String(v))).join('<br>')+'</div></div>';
  if(!x.details)body+='<div class="log-detail-content"><small>Historical log</small><div>This log was created before detailed audit information was enabled. The original action, actor, time and entity information are shown above.</div></div>';
  body+='</div>';
  modal('<div class="modalhead"><div><span class="eyebrow">LOG DETAILS</span><h2>'+esc(x.action||'EVENT')+'</h2></div><button class="close" onclick="b4Close()">×</button></div>'+body);
}
function openLogDetails(index){
  const rows=window.__b4LogRows||[],x=rows[index];
  if(x)openLogDetailsByKey(logKey(x));
}














function studentEdit(id){const x=(S.students||[]).find(s=>Number(s.id)===Number(id))||{};modal('<div class="modalhead"><h2>'+ (id?'Edit student':'Add student')+'</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="saveStudent(event,'+(id||'null')+')"><input id="sc" value="'+esc(x.student_code||'')+'" placeholder="Student code" required><input id="so" value="'+esc(x.official_name||'')+'" placeholder="Official name" required><input id="sd" value="'+esc(x.display_name||'')+'" placeholder="Display name" required><input id="sa" type="file" accept="image/*"><button class="btn primary">Save</button></form>')}
async function saveStudent(e,id){e.preventDefault();try{let d;if(id)d=await api('/api/admin/students/'+id,{method:'PATCH',body:JSON.stringify({studentCode:$('#sc').value,officialName:$('#so').value,displayName:$('#sd').value})});else d=await api('/api/admin/students',{method:'POST',body:JSON.stringify({studentCode:$('#sc').value,officialName:$('#so').value,displayName:$('#sd').value})});close();await loadData();render()}catch(x){toast(x.message)}}
function teacherEdit(id){const x=(S.teachers||[]).find(s=>Number(s.id)===Number(id))||{};modal('<div class="modalhead"><h2>'+ (id?'Edit teacher':'Add teacher')+'</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="saveTeacher(event,'+(id||'null')+')"><input id="tc" value="'+esc(x.teacher_code||'')+'" placeholder="Teacher code" required><input id="to" value="'+esc(x.official_name||'')+'" placeholder="Official name" required><input id="td" value="'+esc(x.display_name||'')+'" placeholder="Display name" required><input id="ta" type="file" accept="image/*"><button class="btn primary">Save</button></form>')}
async function saveTeacher(e,id){e.preventDefault();try{let d;if(id)d=await api('/api/admin/teachers/'+id,{method:'PATCH',body:JSON.stringify({teacherCode:$('#tc').value,officialName:$('#to').value,displayName:$('#td').value})});else d=await api('/api/admin/teachers',{method:'POST',body:JSON.stringify({teacherCode:$('#tc').value,officialName:$('#to').value,displayName:$('#td').value})});close();await loadData();render()}catch(x){toast(x.message)}}
async function studentDelete(id){if(!await confirmAction('Delete student?'))return;try{await api('/api/admin/students/'+id,{method:'DELETE'});await loadData();render()}catch(e){toast(e.message)}}
async function teacherDelete(id){if(!await confirmAction('Delete teacher?'))return;await api('/api/admin/teachers/'+id,{method:'DELETE'});await loadData();render()}
function subjectEdit(id){const x=S.subjects.find(s=>Number(s.id)===Number(id))||{};modal('<div class="modalhead"><h2>Subject</h2><button class="close" onclick="b4Close()">×</button></div><form class="form" onsubmit="saveSubject(event,'+(id||'null')+')"><input id="sn" value="'+esc(x.name||'')+'" placeholder="Subject name" required><input id="st" value="'+esc(x.teacher_name||'')+'" placeholder="Teacher"><button class="btn primary">Save</button></form>')}
async function saveSubject(e,id){e.preventDefault();try{await api(id?'/api/admin/subjects/'+id:'/api/admin/subjects',{method:id?'PATCH':'POST',body:JSON.stringify({name:$('#sn').value,teacherName:$('#st').value})});close();await loadData();render()}catch(x){toast(x.message)}}
async function subjectDelete(id){if(await confirmAction('Delete subject?')){await api('/api/admin/subjects/'+id,{method:'DELETE'});await loadData();render()}}








let examDraft=[];
let examDraftSaveTimer=null;
let examDraftSavePromise=Promise.resolve();
let examDraftRestoreCache=null;
function currentExamBuilderDraft(){
  if(!$('#et'))return null;
  collectExamQuestions();
  return {title:$('#et')?.value||'',description:$('#ed')?.value||'',endsAt:$('#een')?.value||'',duration:$('#dur')?.value||'',questions:examDraft,updatedAt:Date.now()};
}
function saveExamBuilderDraft(){
  const draft=currentExamBuilderDraft();
  if(!draft)return Promise.resolve();
  examDraftSavePromise=examDraftSavePromise.catch(()=>{}).then(()=>api('/api/admin/exam-draft',{method:'PUT',body:JSON.stringify({draft})}));
  return examDraftSavePromise;
}
function queueExamBuilderDraftSave(){
  clearTimeout(examDraftSaveTimer);
  examDraftSaveTimer=setTimeout(()=>saveExamBuilderDraft().catch(()=>{}),500);
}
async function restoreExamBuilderDraft(){
  try{
    const data=await api('/api/admin/exam-draft');
    const d=data?.draft;
    if(d&&Array.isArray(d.questions)&&d.questions.length)return d;
    // One-time migration of drafts saved by the previous browser-only version.
    try{
      const legacy=JSON.parse(localStorage.getItem('b4_exam_builder_draft_v1')||'null');
      if(legacy&&Array.isArray(legacy.questions)&&legacy.questions.length){
        await api('/api/admin/exam-draft',{method:'PUT',body:JSON.stringify({draft:legacy})});
        localStorage.removeItem('b4_exam_builder_draft_v1');
        return legacy;
      }
    }catch{}
  }catch(e){console.warn('Could not restore server exam draft:',e.message)}
  return null;
}
async function clearExamBuilderDraft(){
  clearTimeout(examDraftSaveTimer);
  try{await examDraftSavePromise}catch{}
  try{await api('/api/admin/exam-draft',{method:'DELETE'})}catch(e){console.warn('Could not clear server exam draft:',e.message)}
}
function bindExamBuilderDraftAutosave(){
  const form=$('#et')?.closest('form');if(!form)return;
  form.addEventListener('input',queueExamBuilderDraftSave);
  form.addEventListener('change',queueExamBuilderDraftSave);
  form.addEventListener('focusout',queueExamBuilderDraftSave);
}

function examInputDate(v){return v?String(v).replace(' ','T').slice(0,16):''}
function examDraftFromQuestion(q){const type=q?.question_type||'MCQ';const raw=String(q?.correct_answer??'').trim();return {id:Number(q?.id)||null,questionText:q?.question_text||'',questionType:type,options:Array.isArray(q?.options_json)?q.options_json:[],correctAnswer:type==='TRUE_FALSE'?raw.toUpperCase():raw,points:Number(q?.points||1)}}
function examQuestionHTML(q,i){
  const type=q.questionType||'MCQ';
  const options=(q.options||['Option A','Option B']).map(x=>String(x||''));
  const optionFields=type==='MCQ'?'<div class="answer-list">'+[0,1,2,3].map(j=>'<div class="answer-option"><input data-qopt="'+i+'" data-opt="'+j+'" dir="auto" value="'+esc(options[j]||'')+'" placeholder="Option '+String.fromCharCode(65+j)+'"><button type="button" class="btn ghost" onclick="setExamCorrect('+i+','+j+')">'+(String(q.correctAnswer||'')===String(options[j]||'')?'✓ Correct':'Set correct')+'</button></div>').join('')+'</div>':
    type==='TRUE_FALSE'?'<div class="answer-list"><label class="answer-option"><input type="radio" name="correct-'+i+'" value="TRUE" '+(String(q.correctAnswer||'').toUpperCase()==='TRUE'?'checked':'')+' onchange="setExamTrueFalse('+i+',this.value)"> TRUE</label><label class="answer-option"><input type="radio" name="correct-'+i+'" value="FALSE" '+(String(q.correctAnswer||'').toUpperCase()==='FALSE'?'checked':'')+' onchange="setExamTrueFalse('+i+',this.value)"> FALSE</label></div>':
    '<div class="manual-grade-note"><b>Teacher graded</b><span>This question will not be auto-graded.</span></div>';
  return '<article class="card exam-question question-editor" data-qindex="'+i+'"><div class="head"><div><span class="question-number">Question '+(i+1)+'</span><h3 dir="auto">'+esc(q.questionText||'')+'</h3></div><button type="button" class="btn danger" onclick="removeExamQuestion('+i+')">Remove</button></div><label>Question<textarea data-qtext="'+i+'" rows="3" dir="auto" placeholder="Write the question...">'+esc(q.questionText||'')+'</textarea></label><div class="grid c2"><label>Type<select data-qtype="'+i+'" onchange="examTypeChanged('+i+',this.value)"><option value="MCQ" '+(type==='MCQ'?'selected':'')+'>Multiple choice</option><option value="TRUE_FALSE" '+(type==='TRUE_FALSE'?'selected':'')+'>True / False</option><option value="SHORT" '+(type==='SHORT'?'selected':'')+'>Short answer</option><option value="LONG" '+(type==='LONG'?'selected':'')+'>Long answer</option></select></label><label>Points<input type="number" min="0.5" step="0.5" data-qpoints="'+i+'" value="'+Number(q.points||1)+'"></label>'+(examMode==='PER_QUESTION'?'<label>Minutes for this question<input type="number" min="1" max="60" step="1" data-qminutes="'+i+'" value="'+Math.min(60,Math.max(1,Math.round(Number(q.timeLimitMinutes||1))))+'"></label>':'')+'</div>'+optionFields+'</article>';
}
function renderExamQuestions(){
  const root=$('#examQuestions');
  if(!root)return;
  const questions=examDraft.map(examQuestionHTML).join('');
  root.innerHTML=questions||'<div class="empty">No questions yet. Add one.</div>';
  root.insertAdjacentHTML('beforeend','<div class="exam-add-question-bottom"><button type="button" class="btn ghost exam-add-question-btn" onclick="addExamQuestion()">＋ Add question</button><button type="button" class="btn ghost exam-import-btn" onclick="examImportToggle()">⤓ Import from PDF</button></div>');
}
function addExamQuestion(){collectExamQuestions();examDraft.push({questionText:'',questionType:'MCQ',options:['','','',''],correctAnswer:'',points:1,timeLimitMinutes:1});renderExamQuestions();queueExamBuilderDraftSave()}
// A teacher who already has the paper as a PDF should not retype it. The panel
// opens inside the builder, the PDF goes to the server, and the questions it
// reads come back as ordinary rows: checked, corrected and removed like any
// other question. Nothing is saved to an exam until Save exam is pressed.
// The browser writes "Choose File / No file chosen" on a file input in its own
// language, which cannot be translated. The input is hidden behind a label the
// site controls, so an Arabic page reads Arabic.
function filePickHTML(id,accept,acceptLabel,ar){
  const nameId=id+'Name';
  return '<label class="file-pick"><input id="'+id+'" type="file" accept="'+accept+'" onchange="filePickName(this)">'+
    '<span class="file-pick-btn">'+(ar?'اختار ملف':'Choose file')+'</span>'+
    '<span class="file-pick-name" id="'+nameId+'">'+(ar?'مفيش ملف':'No file chosen')+'</span>'+
    '<span class="file-pick-hint">'+acceptLabel+'</span></label>';
}
function filePickName(input){
  if(!input)return;
  const el=document.getElementById(input.id+'Name');
  if(!el)return;
  const f=input.files&&input.files[0];
  el.textContent=f?f.name:(S.lang==='ar'?'مفيش ملف':'No file chosen');
  el.classList.toggle('has-file',!!f);
}
function examImportPanelHTML(){
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  return '<div class="exam-import-panel" id="examImportPanel" hidden>'+
    '<div class="exam-import-head"><b>'+L('اقرا الامتحان من PDF أو اكتبه','Read the exam from a PDF, or type it')+'</b><span class="muted">'+L('الأسئلة هتتحط تحت تراجعها وتظبطها قبل الحفظ.','Its questions land below, for you to check and fix before saving.')+'</span></div>'+
    '<div class="exam-import-row">'+
      filePickHTML('examPdf','.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',ar?'PDF أو Word':'PDF or Word',ar)+
      filePickHTML('examPhoto','image/*','',ar)+
      '<button type="button" class="btn primary" id="examImportBtn" onclick="examImportRun()">'+L('اقرا الأسئلة','Read the questions')+'</button>'+
      '<button type="button" class="btn ghost" onclick="examImportToggle()">'+L('إلغاء','Cancel')+'</button>'+
    '</div>'+
    '<div class="exam-import-or"><span>'+L('أو اكتب الامتحان هنا','or type the exam here')+'</span></div>'+
    '<textarea id="examText" class="exam-import-text" rows="6" dir="auto" placeholder="'+L('1) السؤال الأول\nA) اختيار\nB) اختيار\n2) صح أم خطأ: ...','1) First question\nA) choice\nB) choice\n2) True or false: ...')+'"></textarea>'+
    '<div class="exam-import-note muted" id="examImportNote" hidden></div>'+
    '<div class="exam-import-note muted" id="examImportPrivacy">'+L('بلاش أسماء طلبة أو فصل أو رقم جلوس: بيتشالوا قبل ما النص يتبعت للقارئ.','No student names, classes or seat numbers: they are removed before the text reaches the reader.')+'</div>'+
  '</div>';
}
function examImportToggle(){
  const panel=$('#examImportPanel');if(!panel)return;
  panel.hidden=!panel.hidden;
  if(!panel.hidden){const input=$('#examPdf');if(input)input.focus()}
}
// What the reader sends back, turned into builder rows. The blank in a "Complete"
// question is already inside its text, so nothing else has to happen here.
function examImportRows(questions){
  const rows=(questions||[]).map(q=>({
    questionText:q.questionText,
    questionType:q.questionType,
    options:q.options&&q.options.length?q.options:['','','',''],
    correctAnswer:q.correctAnswer||'',
    points:q.points||1,
    timeLimitMinutes:1
  }));
  return rows.length?rows:[{questionText:'',questionType:'MCQ',options:['','','',''],correctAnswer:'',points:1,timeLimitMinutes:1}];
}
function examImportSummary(count,data,ar){
  const L=(a,b)=>ar?a:b;
  const worked=Number(data?.workedOutAnswers||0);
  const missing=Number(data?.missingAnswers||0);
  let line=L(count+' سؤال اتقرأ ✓',count+' questions read ✓');
  if(worked)line+=L(' — '+worked+' إجابة محلولة بواسطة الـ AI لأن الورقة مفيهاش إجابة.',' — '+worked+' answers were worked out by the AI because the paper had none.');
  if(missing)line+=L(' — فيه '+missing+' سؤال محتاج إجابة منك.',' — '+missing+' questions still need an answer from you.');
  return line;
}
async function examImportPost(file,text){
  const fd=new FormData();
  if(file)fd.append('file',file);
  if(text)fd.append('text',text);
  const response=await fetch(API+'/api/admin/exam-import',{method:'POST',credentials:'include',body:fd});
  let data={};try{data=await response.json()}catch{}
  if(!response.ok)throw Error(data.error||'Could not read the exam');
  const questions=Array.isArray(data.questions)?data.questions:[];
  if(!questions.length)throw Error('No questions were found');
  return {questions,data};
}
async function examImportRun(){
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  const file=$('#examPdf')?.files?.[0]||$('#examPhoto')?.files?.[0];
  const text=String($('#examText')?.value||'').trim();
  if(!file&&!text)return toast(L('اختار ملف أو صوّر الورقة أو اكتب الامتحان','Choose a file, take a photo, or type the exam'));
  const btn=$('#examImportBtn'),note=$('#examImportNote');
  if(note)note.hidden=false;
  // The builder can be re-rendered by a live sync while the AI is reading, so the
  // header is captured now and the draft is written from these values afterwards.
  const header={title:$('#et')?.value||'',description:$('#ed')?.value||'',endsAt:$('#een')?.value||'',duration:$('#dur')?.value||''};
  if(btn){btn.disabled=true;btn.textContent=L('بيقرا…','Reading…')}
  if(note)note.textContent=L('ده بياخد من ١٠ لـ ٣٠ ثانية حسب حجم الورقة.','This takes 10 to 30 seconds depending on the paper.');
  try{
    const {questions,data}=await examImportPost(file,text);
    collectExamQuestions();
    const onlyStarterRow=examDraft.length===1&&!String(examDraft[0].questionText||'').trim()&&!String(examDraft[0].correctAnswer||'').trim();
    if(onlyStarterRow)examDraft=[];
    questions.forEach(q=>examDraft.push(...examImportRows([q])));
    try{await api('/api/admin/exam-draft',{method:'PUT',body:JSON.stringify({draft:{...header,questions:examDraft,updatedAt:Date.now()}})})}catch{}
    const builderGone=!$('#examQuestions');
    if(builderGone){await examEdit(null,examMode)}else{renderExamQuestions();const panel=$('#examImportPanel');if(panel)panel.hidden=true}
    toast(examImportSummary(questions.length,data,ar));
  }catch(err){
    if(note)note.textContent=err.message||L('حصلت مشكلة، جرّب تاني','Something went wrong, try again');
    if(btn){btn.disabled=false;btn.textContent=L('جرّب تاني','Try again')}
  }
}
// Import Exam: the same reader, but it starts from My exams, asks how the exam
// should run, and then opens the builder with the questions already in it.
function examImportExamOpen(){
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  modal('<div class="modalhead"><div><span class="eyebrow">'+L('استيراد امتحان','IMPORT EXAM')+'</span><h2>'+L('امتحان من ورقة جاهزة','An exam from a paper you already have')+'</h2><p class="muted">'+L('ارفع PDF أو ملف Word، أو صوّر الورقة بالموبايل، وبعدها تختار نوع الامتحان وتلاقي الأسئلة جوه الباني.','Upload a PDF or a Word file, or take a photo of the paper, then pick how the exam should run and the questions are waiting in the builder.')+'</p></div><button class="close" onclick="b4Close()">×</button></div>'+
    '<form class="form" onsubmit="examImportExamRun(event)">'+
      '<div class="file-pick-label">'+L('ملف PDF أو Word (حتى 15 ميجا)','PDF or Word (up to 15 MB)')+'</div>'+
      filePickHTML('examImportFile','.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',ar?'PDF أو Word':'PDF or Word',ar)+
      '<div class="file-pick-label">'+L('أو صوّر الورقة بالموبايل','Or take a photo of the paper')+'</div>'+
      filePickHTML('examImportPhoto','image/*',ar?'من كاميرا الموبايل':'From the phone camera',ar)+
      '<div class="notice" id="examImportExamPrivacy">'+L('بلاش أسماء طلبة أو فصل أو رقم جلوس: بيتشالوا قبل ما النص يتبعت للقارئ.','No student names, classes or seat numbers: they are removed before the text reaches the reader.')+'</div>'+
      '<div class="exam-import-or"><span>'+L('أو الصق الامتحان هنا','or paste the exam here')+'</span></div>'+
      '<label>'+L('نص الامتحان','Exam text')+'<textarea id="examImportText" rows="7" dir="auto" placeholder="'+L('1) السؤال الأول\nA) اختيار\nB) اختيار\n2) صح أم خطأ: ...','1) First question\nA) choice\nB) choice\n2) True or false: ...')+'"></textarea></label>'+
      '<div class="notice" id="examImportExamNote" hidden></div>'+
      '<button class="btn primary" id="examImportExamBtn">'+L('اقرا الأسئلة','Read the questions')+'</button>'+
    '</form>');
}
async function examImportExamRun(event){
  event.preventDefault();
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  const file=$('#examImportFile')?.files?.[0]||$('#examImportPhoto')?.files?.[0];
  const text=String($('#examImportText')?.value||'').trim();
  const note=$('#examImportExamNote'),btn=$('#examImportExamBtn');
  if(note)note.hidden=false;
  if(!file&&!text){if(note)note.textContent=L('ارفع PDF أو Word أو صوّر الورقة، أو الصق نص الامتحان.','Upload a PDF or Word file, take a photo, or paste the exam.');return}
  if(btn){btn.disabled=true;btn.textContent=L('بيقرا…','Reading…')}
  if(note)note.textContent=L('ده بياخد من ١٠ لـ ٣٠ ثانية.','This takes 10 to 30 seconds.');
  try{
    const {questions,data}=await examImportPost(file,text);
    window.__examImportPending={questions,data};
    examImportChooseMode(questions.length,data,ar);
  }catch(err){
    if(note)note.textContent=err.message||L('حصلت مشكلة، جرّب تاني','Something went wrong, try again');
    if(btn){btn.disabled=false;btn.textContent=L('جرّب تاني','Try again')}
  }
}
function examImportChooseMode(count,data,ar){
  const L=(a,b)=>ar?a:b;
  const worked=Number(data?.workedOutAnswers||0);
  modal('<div class="modalhead"><div><span class="eyebrow">'+L('استيراد امتحان','IMPORT EXAM')+'</span><h2>'+L('الامتحان هيشتغل إزاي؟','How should the exam run?')+'</h2><p class="muted">'+L(count+' سؤال اتقرأ. اختار النوع وهنفتحلك الباني بيهم.',''+count+' questions read. Pick the type and the builder opens with them.')+(worked?L(' و'+worked+' إجابة محلولة بواسطة الـ AI.',' '+worked+' answers were worked out by the AI.'):'')+'</p></div><button class="close" onclick="b4Close()">×</button></div>'+
    '<div class="exam-mode-grid">'+
    '<button type="button" class="exam-mode-card" onclick="examImportStart(\'NORMAL\')"><span class="exam-mode-ico">'+icon('exam')+'</span><b>'+L('امتحان عادي','Normal exam')+'</b><span class="muted">'+L('كل الأسئلة في صفحة واحدة ووقت واحد للامتحان كله.','Every question on one page, with one timer for the whole exam.')+'</span><em>'+L('كلاسيك','Classic')+'</em></button>'+
    '<button type="button" class="exam-mode-card" onclick="examImportStart(\'PER_QUESTION\')"><span class="exam-mode-ico">'+icon('check')+'</span><b>'+L('وقت لكل سؤال','Per-question timer')+'</b><span class="muted">'+L('سؤال واحد في المرة، ووقت لكل سؤال، ومفيش رجوع لسؤال فات.','One question at a time, a timer for each, and no going back.')+'</span><em>'+L('موقوت','Timed')+'</em></button>'+
    '</div>');
}
async function examImportStart(mode){
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  const pending=window.__examImportPending;
  if(!pending)return;
  examMode=mode==='PER_QUESTION'?'PER_QUESTION':'NORMAL';
  examBuilderId=null;
  examBuilderHeader={title:'',description:'',endsAt:'',duration:''};
  examDraft=examImportRows(pending.questions);
  window.__examImportPending=null;
  try{await api('/api/admin/exam-draft',{method:'PUT',body:JSON.stringify({draft:{...examBuilderHeader,questions:examDraft,updatedAt:Date.now()}})})}catch{}
  try{close(true)}catch(e){}
  $('#back')?.classList.remove('show');
  const box=$('#modal');if(box)box.innerHTML='';
  go('exam-builder');
  toast(examImportSummary(pending.questions.length,pending.data,ar));
}
function removeExamQuestion(i){collectExamQuestions();if(examDraft.length<=1)return toast('An exam needs at least one question');examDraft.splice(i,1);renderExamQuestions();queueExamBuilderDraftSave()}
function setExamTrueFalse(i,value){
  const answer=String(value||'').trim().toUpperCase();
  if(!['TRUE','FALSE'].includes(answer))return;
  if(!examDraft[i])return;
  examDraft[i].questionType='TRUE_FALSE';
  examDraft[i].correctAnswer=answer;
  queueExamBuilderDraftSave();
}
function setExamCorrect(i,j){
  collectExamQuestions();
  const card=document.querySelector('[data-qindex="'+i+'"]');
  const selected=String(card?.querySelector('[data-qopt="'+i+'"][data-opt="'+j+'"]')?.value||'').trim();
  if(!selected)return toast('Enter the option text before setting it as correct');
  examDraft[i].correctAnswer=selected;
  renderExamQuestions();
  queueExamBuilderDraftSave();
}
function examTypeChanged(i,type){
  collectExamQuestions();
  examDraft[i].questionType=type;
  examDraft[i].correctAnswer=type==='TRUE_FALSE'?'TRUE':'';
  if(type==='MCQ')examDraft[i].options=['','','',''];
  else examDraft[i].options=[];
  renderExamQuestions();
  queueExamBuilderDraftSave();
}
function collectExamQuestions(){
  document.querySelectorAll('[data-qindex]').forEach(card=>{
    const i=Number(card.dataset.qindex);if(!examDraft[i])return;
    examDraft[i].questionText=card.querySelector('[data-qtext]')?.value?.trim()||'';
    examDraft[i].points=Number(card.querySelector('[data-qpoints]')?.value||1);
    const minField=card.querySelector('[data-qminutes]');
    if(minField)examDraft[i].timeLimitMinutes=Number(minField.value||0);
    const type=card.querySelector('[data-qtype]')?.value||examDraft[i].questionType;examDraft[i].questionType=type;
    if(type==='MCQ'){
      const previousOptions=Array.isArray(examDraft[i].options)?[...examDraft[i].options]:[];
      const previousCorrect=String(examDraft[i].correctAnswer||'').trim();
      const nextOptions=[...card.querySelectorAll('[data-qopt="'+i+'"]')].map(x=>x.value.trim());
      const correctIndex=previousOptions.findIndex(x=>String(x||'').trim()===previousCorrect);
      if(correctIndex>=0&&nextOptions[correctIndex])examDraft[i].correctAnswer=nextOptions[correctIndex];
      examDraft[i].options=nextOptions;
    }else if(type==='TRUE_FALSE'){
      const selected=card.querySelector('input[name="correct-'+i+'"]:checked');
      if(selected)examDraft[i].correctAnswer=String(selected.value).trim().toUpperCase();
      else examDraft[i].correctAnswer=String(examDraft[i].correctAnswer||'').trim().toUpperCase();
    }else{
      examDraft[i].correctAnswer='';
    }
  });
}
function examModePicker(){
  modal('<div class="modalhead"><div><span class="eyebrow">NEW EXAM</span><h2>How should the exam run?</h2><p class="muted">Pick the timing style. You can change it later from Edit.</p></div><button class="close" onclick="b4Close()">×</button></div>'
    +'<div class="exam-mode-grid">'
    +'<button type="button" class="exam-mode-card" onclick="b4Close();examEdit(null,\'NORMAL\')"><span class="exam-mode-ico">'+icon('exam')+'</span><b>Normal exam</b><span class="muted">Every question on one page, with one timer for the whole exam.</span><em>Classic</em></button>'
    +'<button type="button" class="exam-mode-card" onclick="b4Close();examEdit(null,\'PER_QUESTION\')"><span class="exam-mode-ico">'+icon('check')+'</span><b>Per-question timer</b><span class="muted">One question at a time. You set the seconds for each question: when the time ends it moves on by itself, the taker can skip early, and nobody can go back to a question.</span><em>Timed</em></button>'
    +'</div>');
}
let examMode='NORMAL';
let examBuilderId=null;
let examBuilderHeader={title:'',description:'',endsAt:'',duration:''};
let examBuilderRestoring=false;
// Creating or editing an exam is a page of its own, not a pop-up: a real paper can
// run to forty questions, and a dialog gave them no room to be read or edited.
function examBuilderV(){
  const ar=S.lang==='ar',L=(a,b)=>ar?a:b;
  const h=examBuilderHeader||{};
  const editing=!!examBuilderId;
  return title(editing?L('تعديل الامتحان','Edit exam'):L('امتحان جديد','New exam'),L('بيانات الامتحان وأسئلته في صفحة واحدة. الحفظ من تحت.','The exam and its questions in one page. Save from the bottom.'))+
    '<form class="form exam-builder-page" onsubmit="saveExam(event,'+(examBuilderId||'null')+')">'+
      '<article class="card exam-builder-head">'+
        '<label>'+L('العنوان','Title')+'<input id="et" dir="auto" value="'+esc(h.title||'')+'" placeholder="'+L('اسم الامتحان','Exam title')+'" required></label>'+
        '<label>'+L('الوصف','Description')+'<textarea id="ed" rows="3" dir="auto" placeholder="'+L('اختياري','Optional')+'">'+esc(h.description||'')+'</textarea></label>'+
        '<div class="exam-builder-meta">'+
          '<label>'+L('آخر موعد','Deadline')+'<input id="een" type="datetime-local" value="'+esc(h.endsAt||'')+'"></label>'+
          (examMode==='PER_QUESTION'?'':'<label>'+L('المدة (دقائق)','Time limit (minutes)')+'<input id="dur" type="number" min="1" value="'+esc(h.duration||'')+'" placeholder="'+L('اختياري','Optional')+'"></label>')+
        '</div>'+
      '</article>'+
      '<div class="head exam-builder-qhead"><h3>'+L('الأسئلة','Questions')+'</h3><span class="muted">'+L('أضف من تحت، أو اقراها من PDF','Add them below, or read them from a PDF')+'</span></div>'+
      examImportPanelHTML()+
      '<div id="examQuestions"></div>'+
      '<div class="exam-builder-actions">'+
        '<button class="btn primary" type="submit">'+L('حفظ الامتحان','Save exam')+'</button>'+
        '<button class="btn ghost" type="button" onclick="examBuilderCancel()">'+L('رجوع','Back')+'</button>'+
      '</div>'+
    '</form>';
}
function bindExamBuilderHeader(){
  const fields={et:'title',ed:'description',een:'endsAt',dur:'duration'};
  Object.entries(fields).forEach(([id,key])=>{
    const el=$('#'+id);if(!el)return;
    el.addEventListener('input',()=>{examBuilderHeader[key]=el.value});
  });
}
function examBuilderCancel(){
  collectExamQuestions();
  if(examDraft.some(question=>String(question.questionText||'').trim()))queueExamBuilderDraftSave();
  go('exams');
}
async function examEdit(id,mode){
  if(!id&&!mode){examModePicker();return}
  examMode=mode==='PER_QUESTION'?'PER_QUESTION':'NORMAL';
  let x=S.exams.find(a=>Number(a.id)===Number(id))||{}, questions=[];
  if(id){try{const d=await api('/api/exams/'+id+'/edit');x=d.exam;questions=(d.questions||[]).map(examDraftFromQuestion)}catch(e){return toast(e.message)}}
  if(id){
    try{
      const m=await api('/api/exams/'+id+'/mode',{cache:'no-store'});
      examMode=m.mode==='PER_QUESTION'?'PER_QUESTION':'NORMAL';
      (m.seconds||[]).forEach((sec,i)=>{if(questions[i])questions[i].timeLimitMinutes=Math.min(60,Math.max(1,Math.round((Number(sec)||60)/60)))});
    }catch(e){console.warn('Could not load the exam mode:',e.message)}
  }
  const savedDraft=!id?await restoreExamBuilderDraft():null;
  if(savedDraft){x={...x,title:savedDraft.title,description:savedDraft.description,ends_at:savedDraft.endsAt,duration_minutes:savedDraft.duration};questions=savedDraft.questions}
  examDraft=questions.length?questions:[{questionText:'',questionType:'MCQ',options:['','','',''],correctAnswer:'',points:1,timeLimitMinutes:1}];
  examBuilderId=id?Number(id):null;
  examBuilderHeader={title:x.title||'',description:x.description||'',endsAt:examInputDate(x.ends_at)||'',duration:x.duration_minutes?String(x.duration_minutes):''};
  // The mode picker is a dialog; it must be gone before the page takes over.
  try{close(true)}catch(e){}
  $('#back')?.classList.remove('show');
  const box=$('#modal');if(box)box.innerHTML='';
  go('exam-builder');
  window.scrollTo({top:0,behavior:'smooth'});
}
async function saveExam(e,id){
  e.preventDefault();collectExamQuestions();
  const qs=examDraft.map((q,i)=>{
    const card=document.querySelector('[data-qindex="'+i+'"]');
    const type=card?.querySelector('[data-qtype]')?.value||q.questionType;
    const selectedTrueFalse=type==='TRUE_FALSE'?card?.querySelector('input[name="correct-'+i+'"]:checked')?.value:null;
    const correctAnswer=type==='TRUE_FALSE'?String(selectedTrueFalse??q.correctAnswer??'').trim().toUpperCase():(type==='MCQ'?(q.correctAnswer||null):null);
    const minutes=Math.min(60,Math.max(1,Math.round(Number(card?.querySelector('[data-qminutes]')?.value||q.timeLimitMinutes||1))));
    return {id:q.id||null,questionText:card?.querySelector('[data-qtext]')?.value?.trim()??q.questionText,questionType:type,options:type==='MCQ'?(q.options||[]).filter(v=>String(v||'').trim()):[],correctAnswer,points:Number(card?.querySelector('[data-qpoints]')?.value||q.points||1),timeLimitSeconds:minutes*60};
  }).filter(q=>q.questionText);
  if(!qs.length)return toast('Add at least one question');
  if(qs.some(q=>q.questionType==='MCQ'&&(!q.options||q.options.length<2||!q.correctAnswer)))return toast('Each MCQ needs at least 2 options and a correct answer');
  if(qs.some(q=>q.questionType==='TRUE_FALSE'&&!['TRUE','FALSE'].includes(String(q.correctAnswer||'').trim().toUpperCase())))return toast('Choose TRUE or FALSE for every true/false question');
  if(examMode==='PER_QUESTION'&&qs.some(q=>!(Number(q.timeLimitSeconds)>=60&&Number(q.timeLimitSeconds)<=3600)))return toast('Give every question a time between 1 and 60 minutes');
  const b={title:$('#et').value.trim(),description:$('#ed').value,endsAt:$('#een').value||null,durationMinutes:examMode==='PER_QUESTION'?null:(Number($('#dur')?.value)||null),questions:qs};
  try{
    const saved=await api(id?'/api/admin/exams/'+id:'/api/admin/exams',{method:id?'PATCH':'POST',body:JSON.stringify(b)});
    const savedId=Number(id||saved?.id||0);
    if(savedId){
      try{await api('/api/exams/'+savedId+'/mode',{method:'POST',body:JSON.stringify({mode:examMode,seconds:qs.map(q=>Number(q.timeLimitSeconds)||0)})})}
      catch(modeError){toast(modeError.message||'The exam saved but its timing mode did not')}
    }
    if(!id){
      await clearExamBuilderDraft();
      const key=activeModalDraftKey;
      if(key)modalDrafts.delete(key);
      examDraft=[];
    }
    examBuilderId=null;
    examBuilderHeader={title:'',description:'',endsAt:'',duration:''};
    S.view='exams';
    await loadData();render();toast(S.lang==='ar'?'تم حفظ الامتحان ✓':'Exam saved ✓')
  }catch(x){toast(x.message)}
}
async function startExam(id,name){
  const takerName=String(name||S.takerName||'').trim();
  if(S.me&&!takerName&&S.me.role!=='TAKER'){ /* creator previewing */ }
  S.pendingExamId=Number(id);
  S.takerName=takerName||S.takerName||'';
  window.examExitAllowed=false;
  S.view='exam-fullscreen';
  render();
  window.scrollTo({top:0,behavior:'smooth'});
}
async function enterExamFullscreen(){
  const id=Number(S.pendingExamId||0);
  if(!id)return;
  const root=document.documentElement;
  try{
    if(!document.fullscreenElement){
      if(!root.requestFullscreen)throw new Error('Fullscreen is not supported in this browser. Open the exam in Chrome or the installed app.');
      await root.requestFullscreen({navigationUI:'hide'});
    }
  }catch(e){
    toast(e.message||'Please allow Full Screen to start the exam.');
    return;
  }
  const screenWidth=Number(window.screen?.width||0);
  const screenHeight=Number(window.screen?.height||0);
  const width=Number(window.innerWidth||0);
  const height=Number(window.innerHeight||0);
  if((screenWidth&&width<screenWidth*0.78)||(screenHeight&&height<screenHeight*0.68)){
    try{if(document.fullscreenElement)await document.exitFullscreen()}catch{}
    toast('Exit Split Screen / Pop-up View, then press Full Screen again.');
    return;
  }
  window.examExitAllowed=false;
  window.examFullscreenRequired=true;
  captureExamViewport();
  try{
    const d=await api('/api/exams/'+id+'/start',{method:'POST',body:JSON.stringify({name:S.takerName||''})});
    S.pendingExamId=null;
    S.examRun={id,exam:d.exam,attempt:d.attempt,questions:d.questions||[],answers:d.answers||{},imageQuestionIds:d.imageQuestionIds||[],perQuestion:d.perQuestion||null};
    S.view='exam-run';render();window.scrollTo({top:0,behavior:'smooth'});startExamTimer(d.attempt?.deadline,id);if(d.exam?.mode==='PER_QUESTION')startPerQuestionTimer();
  }catch(e){
    try{if(document.fullscreenElement)await document.exitFullscreen()}catch{}
    if(/already submitted/i.test(e.message)){S.pendingExamId=null;loadStudentExamAnswers(id);return}
    if(e?.data?.examLocked||/Exam Locked/i.test(e.message)){
      S.pendingExamId=null;
      S.examRun={id,locked:true,lockMessage:e.message};
      S.view='exam-locked';
      render();
      return;
    }
    if(e?.data?.examClosed||e?.data?.examInUse||/exam is closed|not open yet|another device/i.test(String(e.message||''))){S.pendingExamId=null;S.examRun={id,lockMessage:e.message};S.view='exam-unavailable';render();return}
    toast(e.message);
  }
}
async function copyExamLink(id){
   const url=location.origin+'/?view=exams&id='+encodeURIComponent(Number(id));
   try{await navigator.clipboard.writeText(url);toast('Exam link copied ✓')}catch{modal('<div class="modalhead"><h2>Exam Link</h2><button class="close" onclick="b4Close()">×</button></div><p class="muted">Copy this link and send it to your students.</p><input id="examShareLink" readonly value="'+esc(url)+'"><button class="btn primary" onclick="document.getElementById(\'examShareLink\').select();document.execCommand(\'copy\');toast(\'Link copied ✓\')">Copy Link</button>')}
}
function examFullscreenV(){
  const id=Number(S.pendingExamId||0);
  return title('Prepare Exam','Enter Full Screen before starting your attempt.')+
    '<div class="exam-fullscreen-card"><div class="exam-lock-icon">'+icon('expand')+'</div><span class="eyebrow">'+(S.lang==='ar'?'مركز الامتحانات':'EXAM CENTER')+'</span><h2>Ready to start?</h2><p class="muted">Press the button below to show the exam in Full Screen. Close any floating windows and leave Split Screen before continuing.</p><div class="exam-fullscreen-actions"><button class="btn primary" onclick="enterExamFullscreen()">'+icon('expand')+' Full Screen &amp; Start Exam</button><button class="btn ghost" onclick="S.pendingExamId=null;go(\'exams\')">Cancel</button></div></div>';
}
// One question at a time: the server owns the clock, so the countdown here is
// only a display of the deadline the server gave us.
function examQuestionBody(q,r,savedAnswer){
  const type=q.question_type||'MCQ';
  const opts=q.options_json||[];
  if(type==='MCQ'){
    return `<div class="exam-choice-list">${opts.map((o,j)=>`<label class="exam-choice"><input type="radio" name="q${q.id}" value="${esc(o)}" ${savedAnswer===String(o)?'checked':''} onchange="queueExamAnswerSave(${Number(r.id)})"><span class="choice-letter">${String.fromCharCode(65+j)}</span><span>${esc(o)}</span></label>`).join('')}</div>`;
  }
  if(type==='TRUE_FALSE'){
    return `<div class="exam-choice-list tf-list"><label class="exam-choice true"><input type="radio" name="q${q.id}" value="TRUE" ${savedAnswer==='TRUE'?'checked':''} onchange="queueExamAnswerSave(${Number(r.id)})"><span class="choice-icon">✓</span><span>True</span></label><label class="exam-choice false"><input type="radio" name="q${q.id}" value="FALSE" ${savedAnswer==='FALSE'?'checked':''} onchange="queueExamAnswerSave(${Number(r.id)})"><span class="choice-icon">✕</span><span>False</span></label></div>`;
  }
  if(type==='LONG'){
    const hasPhoto=(r.imageQuestionIds||[]).map(String).includes(String(q.id));
    const photoUrl=API+'/api/exams/'+Number(r.id)+'/questions/'+Number(q.id)+'/image';
    return `<div class="exam-long-answer"><label class="exam-answer-box"><span>Your answer</span><textarea name="q${q.id}" rows="6" oninput="queueExamAnswerSave(${Number(r.id)})" placeholder="Write your long answer here…">${esc(savedAnswer)}</textarea></label><div class="exam-photo-answer"><span class="exam-photo-label">Or send a photo of your handwritten answer</span><p class="muted">Type the answer above, take a photo, or use both.</p><input id="examLongPhoto${q.id}" class="exam-photo-input" type="file" accept="image/*" capture="environment" onpointerdown="beginExamCameraCapture()" ontouchstart="beginExamCameraCapture()" onclick="beginExamCameraCapture()" onchange="uploadLongAnswerPhoto(event,${Number(r.id)},${Number(q.id)})" oncancel="cancelExamCameraCapture()"><label class="btn ghost exam-photo-button" for="examLongPhoto${q.id}" onpointerdown="beginExamCameraCapture()" ontouchstart="beginExamCameraCapture()" onclick="beginExamCameraCapture()">${icon('camera')} ${hasPhoto?'Retake answer photo':'Open camera & take photo'}</label><div id="examLongPhotoStatus${q.id}" class="muted exam-photo-status">${hasPhoto?'Photo saved ✓':'No photo uploaded yet'}</div><img id="examLongPhotoPreview${q.id}" class="exam-photo-preview" ${hasPhoto?'src="'+photoUrl+'"':'hidden'} alt="Your answer photo"></div></div>`;
  }
  return `<label class="exam-answer-box"><span>Your answer</span><textarea name="q${q.id}" rows="4" oninput="queueExamAnswerSave(${Number(r.id)})" placeholder="Write your short answer here…">${esc(savedAnswer)}</textarea></label>`;
}
function perQuestionRunV(){
  const r=S.examRun||{},qs=r.questions||[];
  const pq=r.perQuestion||{};
  const total=qs.length;
  const i=Math.max(0,Math.min(Math.max(0,total-1),Number(pq.index)||0));
  const q=qs[i]||{};
  const saved=String((r.answers||{})[String(q.id)]??'');
  const last=i>=total-1;
  const type=String(q.question_type||'MCQ');
  const hasTotal=r.exam?.mode!=='PER_QUESTION'&&(!!r.attempt?.deadline||Number(r.exam?.duration_minutes||0)>0);
  return title('Take Exam',esc(r.exam?.title||'Exam'),'')+
    '<div class="exam-page-shell"><div class="exam-run-hero"><div><span class="eyebrow">PER-QUESTION MODE</span><h2>'+esc(r.exam?.title||'Exam')+'</h2><p>Question '+(i+1)+' of '+total+'. When the question time ends the exam moves on by itself, and you cannot go back.</p></div><div class="exam-timer-stack"><div id="pqTimer" class="exam-timer">Loading…</div>'+(hasTotal?'<div id="examTimer" class="exam-timer exam-timer-total"></div>':'')+'</div></div>'+
    '<form class="exam-page-form" id="examRunForm" onsubmit="'+(last?'submitExam(event,'+Number(r.id)+')':'advancePerQuestion(\'next\');return false')+'">'+
    '<div class="pq-progress"><div class="pq-progress-bar" style="width:'+Math.round(((i+1)/Math.max(1,total))*100)+'%"></div></div>'+
    '<article class="exam-run-question"><div class="exam-question-top"><span class="question-number">Question '+(i+1)+' of '+total+'</span><span class="badge">'+esc(type==='TRUE_FALSE'?'TRUE / FALSE':type)+'</span></div><h3>'+esc(q.question_text||'')+'</h3>'+examQuestionBody(q,r,saved)+'</article>'+
    '<div class="exam-submit-row"><p class="muted">'+(last?'This is the last question.':'You cannot return to a question once it is done.')+'</p>'+
    (last?'<button id="examSubmitBtn" class="btn primary">Finish exam</button>':'<button class="btn primary">Next question →</button>')+
    '</div></form></div>';
}
function startPerQuestionTimer(){
  clearInterval(window.pqTimer);
  const tick=()=>{
    const r=S.examRun||{},box=$('#pqTimer');
    if(!box||r.exam?.mode!=='PER_QUESTION'){clearInterval(window.pqTimer);return}
    const deadline=Number(r.perQuestion?.questionDeadlineMs||0);
    const ar=S.lang==='ar';
    if(!deadline){box.textContent=ar?'مفيش وقت محدد للسؤال':'No limit on this question';return}
    const left=Math.max(0,deadline-Date.now());
    const sec=Math.ceil(left/1000),m=Math.floor(sec/60),ss=sec%60;
    box.textContent=(ar?'وقت السؤال':'Question time')+' • '+String(m).padStart(2,'0')+':'+String(ss).padStart(2,'0');
    box.classList.toggle('warn',left<=15000&&left>5000);
    box.classList.toggle('danger',left<=5000);
    if(left<=0){clearInterval(window.pqTimer);advancePerQuestion('time')}
  };
  window.pqTimerTick=tick;
  tick();
  window.pqTimer=setInterval(tick,500);
}
async function advancePerQuestion(reason){
  const r=S.examRun||{},id=Number(r.id||0);
  if(!id||window.pqBusy)return;
  window.pqBusy=true;
  clearInterval(window.pqTimer);
  try{
    const answers=collectExamAnswers();
    r.answers={...(r.answers||{}),...answers};
    if(reason!=='time'&&Object.keys(answers).length){
      try{await api('/api/exams/'+id+'/save',{method:'PUT',body:JSON.stringify({answers})})}catch(e){console.warn('Could not save before moving on:',e.message)}
    }
    const d=await api('/api/exams/'+id+'/advance',{method:'POST',body:JSON.stringify({reason})});
    if(d.finished){
      window.pqBusy=false;
      toast('That was the last question');
      await submitExam({preventDefault:()=>{}},id,true);
      return;
    }
    r.perQuestion={index:Number(d.index)||0,total:Number(d.total)||(r.questions||[]).length,questionDeadlineMs:Number(d.deadlineMs)||null,finished:false};
    render();
    window.scrollTo({top:0,behavior:'smooth'});
    startExamTimer(r.attempt?.deadline,id);
    startPerQuestionTimer();
  }catch(e){
    toast(e.message||'Could not move to the next question');
    startPerQuestionTimer();
  }finally{
    window.pqBusy=false;
  }
}

function examRunV(){
  const r=S.examRun||{};
  if(r.exam?.mode==='PER_QUESTION')return perQuestionRunV();
  const questions=r.questions||[];
  const cards=questions.map((q,i)=>{
    const type=q.question_type||'MCQ';
    const savedAnswer=String((r.answers||{})[String(q.id)]??'');
    const body=examQuestionBody(q,r,savedAnswer);
    return `<article class="exam-run-question"><div class="exam-question-top"><span class="question-number">Question ${i+1}</span><span class="badge">${esc(type==='TRUE_FALSE'?'TRUE / FALSE':type)}</span></div><h3>${esc(q.question_text)}</h3>${body}</article>`;
  }).join('');
  return title('Take Exam',esc(r.exam?.title||'Exam'),'')+
    `<div class="exam-page-shell"><div class="exam-run-hero"><div><span class="eyebrow">${S.lang==='ar'?'مركز الامتحانات':'EXAM CENTER'}</span><h2>${esc(r.exam?.title||'Exam')}</h2><p>${esc(r.exam?.description||'Answer each question carefully. MCQ and True/False are auto-graded. Short and Long answers are reviewed by the teacher.')}</p></div><div id="examTimer" class="exam-timer">Loading…</div></div><form class="exam-page-form" id="examRunForm" onsubmit="submitExam(event,${Number(r.id)})">${cards}<div class="exam-submit-row"><p class="muted">Your answers are saved when you submit the exam. Short and Long answers will be reviewed by the teacher.</p><button id="examSubmitBtn" class="btn primary">Submit Exam</button></div></form></div>`;
}
function startExamTimer(deadline,id){
  clearInterval(window.examTimer);clearInterval(window.examAnswersTimer);
  const raw=deadline?new Date(deadline).getTime():NaN;
  const duration=Number(S.examRun?.exam?.duration_minutes||0);
  const started=Number(S.examRun?.attempt?.started_at?new Date(S.examRun.attempt.started_at).getTime():NaN);
  const end=Number.isFinite(raw)?raw:(duration>0&&Number.isFinite(started)?started+duration*60000:null);
  const tick=()=>{
    // Look the element up on every tick: a re-render replaces it, and the old
    // captured node left the clock blank until the next second - the "freeze"
    // people saw on a phone right after the exam opened.
    const box=$('#examTimer');
    if(!box)return;
    const ar=S.lang==='ar';
    if(!end){box.textContent=ar?'من غير وقت محدد':'No time limit';return}
    const left=Math.max(0,end-Date.now()),sec=Math.floor(left/1000),m=Math.floor(sec/60),s=sec%60;
    const text=(ar?'الوقت الباقي':'Time remaining')+' • '+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
    if(box.textContent!==text)box.textContent=text;
    box.classList.toggle('warn',left<=60000&&left>15000);
    box.classList.toggle('danger',left<=15000);
    if(left<=0){
      clearInterval(window.examTimer);
      toast(S.lang==='ar'?'الوقت خلص — بسلّم الامتحان':'Time is over — submitting exam');
      const form=$('#examRunForm');
      if(form)submitExam({preventDefault:()=>{}},id,true);
    }
  };
  window.examTimerTick=tick;
  tick();
  // 250ms beats 1000ms here: mobile browsers throttle timers, and recomputing
  // from the deadline keeps the clock honest even when a tick is late.
  window.examTimer=setInterval(tick,250);
}
function cancelExamCameraCapture(){
  finishExamCameraCapture(false);
}
async function compressExamPhoto(file){
  const bitmap=await createImageBitmap(file);
  let maxSide=1600,quality=0.72,blob=null;
  for(let attempt=0;attempt<3;attempt++){
    const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d',{alpha:false}).drawImage(bitmap,0,0,canvas.width,canvas.height);
    blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(blob&&blob.size<=1800*1024)break;
    maxSide=attempt===0?1440:1200;quality=attempt===0?0.64:0.56;
  }
  bitmap.close?.();
  if(!blob||blob.size>2*1024*1024)throw new Error('Photo is still too large. Try taking it again in better lighting.');
  return new File([blob],'exam-answer.jpg',{type:'image/jpeg',lastModified:Date.now()});
}
async function uploadLongAnswerPhoto(event,examId,questionId){
  const input=event.target,file=input.files?.[0];
  finishExamCameraCapture(!!file);
  if(!file)return;
  const status=$('#examLongPhotoStatus'+questionId),preview=$('#examLongPhotoPreview'+questionId);
  if(status)status.textContent='Compressing photo…';
  try{
    const compressed=await compressExamPhoto(file);
    const fd=new FormData();fd.append('image',compressed);
    const response=await fetch(API+'/api/exams/'+examId+'/questions/'+questionId+'/image',{method:'POST',credentials:'include',body:fd});
    let data={};try{data=await response.json()}catch{}
    if(!response.ok)throw new Error(data.error||'Photo upload failed');
    const ids=new Set((S.examRun?.imageQuestionIds||[]).map(String));ids.add(String(questionId));
    S.examRun.imageQuestionIds=[...ids];
    if(preview){preview.src=API+'/api/exams/'+examId+'/questions/'+questionId+'/image?t='+Date.now();preview.hidden=false}
    if(status)status.textContent='Photo saved ✓ ('+Math.max(1,Math.round(data.sizeBytes/1024))+' KB)';
    const label=document.querySelector('label[for="examLongPhoto'+questionId+'"]');if(label)label.innerHTML=icon('camera')+' Retake answer photo';
  }catch(e){if(status)status.textContent=e.message;toast(e.message)}
  finally{input.value=''}
}
let examSaveTimer=null;
let examSaveInFlight=false;
let examSavePending=null;
function collectExamAnswers(){
  const form=$('#examRunForm'),answers={};
  const carried=(S.examRun?.exam?.mode==='PER_QUESTION')?{...(S.examRun?.answers||{})}:{};
  if(!form)return carried;
  form.querySelectorAll('[name^="q"]').forEach(x=>{
    if(x.type==='radio'){if(x.checked)answers[x.name.slice(1)]=x.value;}
    else if(x.tagName==='TEXTAREA')answers[x.name.slice(1)]=x.value;
  });
  return {...carried,...answers};
}
let lastExamScreenshotReportAt=0,lastExamCopyWarningAt=0;
async function reportExamScreenshotAttempt(){
  const id=Number(S.examRun?.id||0);if(!id||S.view!=='exam-run'||window.examExitAllowed)return;
  const now=Date.now();if(now-lastExamScreenshotReportAt<1800)return;lastExamScreenshotReportAt=now;
  try{
    const response=await fetch(API+'/api/exams/'+id+'/security-event',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({eventType:'SCREENSHOT_ATTEMPT',source:'PRINT_SCREEN_KEY'})});
    if(!response.ok)throw new Error('HTTP '+response.status);
    toast(S.lang==='ar'?'تم رصد محاولة Screenshot وتسجيلها':'Screenshot attempt detected and recorded');
  }catch(e){console.warn('Could not record screenshot attempt:',e?.message||e);}
}
function isExamContentTarget(target){return S.view==='exam-run'&&!!target&&!!target.closest?.('#examRunForm');}
function installExamContentProtection(){
  if(window.b4ExamContentProtectionInstalled)return;window.b4ExamContentProtectionInstalled=true;
  document.addEventListener('contextmenu',e=>{if(isExamContentTarget(e.target)){e.preventDefault();e.stopPropagation();}},true);
  document.addEventListener('copy',e=>{if(!isExamContentTarget(e.target))return;e.preventDefault();const n=Date.now();if(n-lastExamCopyWarningAt>1800){lastExamCopyWarningAt=n;toast(S.lang==='ar'?'النسخ غير متاح أثناء الامتحان':'Copying is disabled during the exam');}},true);
  document.addEventListener('cut',e=>{if(isExamContentTarget(e.target)){e.preventDefault();e.stopPropagation();}},true);
  document.addEventListener('selectstart',e=>{if(isExamContentTarget(e.target)&&!e.target.closest('input,textarea,[contenteditable="true"]'))e.preventDefault();},true);
  document.addEventListener('dragstart',e=>{if(isExamContentTarget(e.target)){e.preventDefault();e.stopPropagation();}},true);
  document.addEventListener('keydown',e=>{
    if(S.view!=='exam-run')return;
    if(e.key==='PrintScreen'){
      e.preventDefault();
      lockActiveExam('SCREENSHOT_KEY_DETECTED');
      showExamLockedIfNeeded();
      return;
    }
    if((e.ctrlKey||e.metaKey)&&['c','x'].includes(String(e.key||'').toLowerCase())){
      const anchor=window.getSelection?.()?.anchorNode?.parentElement||null;
      if(isExamContentTarget(e.target)||isExamContentTarget(anchor)){e.preventDefault();e.stopPropagation();const n=Date.now();if(n-lastExamCopyWarningAt>1800){lastExamCopyWarningAt=n;toast(S.lang==='ar'?'النسخ غير متاح أثناء الامتحان':'Copying is disabled during the exam');}}
    }
  },true);
  // Browsers do not expose reliable OS-level screenshot, screen-recording, or screen-sharing events.
}

async function saveExamAnswers(id,keepalive=false){
  const answers=collectExamAnswers();
  examSavePending={id,answers};
  if(examSaveInFlight)return;
  examSaveInFlight=true;
  try{
    while(examSavePending){
      const current=examSavePending;examSavePending=null;
      await api('/api/exams/'+current.id+'/save',{method:'PUT',body:JSON.stringify({answers:current.answers}),keepalive});
    }
  }catch(e){if(!keepalive)console.warn('Exam autosave failed:',e.message);}
  finally{examSaveInFlight=false;}
}
function queueExamAnswerSave(id){
  clearTimeout(examSaveTimer);
  examSaveTimer=setTimeout(()=>saveExamAnswers(id),350);
}
async function submitExam(e,id,auto=false){
  if(window.examSubmitInProgress)return;
  window.examSubmitInProgress=true;
  e.preventDefault?.();window.examExitAllowed=true;clearInterval(window.examTimer);
  clearTimeout(examSaveTimer);
  const answers=collectExamAnswers();
  const submitBtn=$('#examSubmitBtn');if(submitBtn)submitBtn.disabled=true;
  try{
    await saveExamAnswers(id);
    const d=await api('/api/exams/'+id+'/submit',{method:'POST',body:JSON.stringify({answers})});
    S.examRun=null;
    if(auto){
      toast('Time is up — your exam was submitted.');
      await loadStudentExamAnswers(id);
    }else{
      let resultPercent=Number(d.percent||0),correctQuestions=null,totalQuestions=null,waitingQuestions=0;
      try{
        const review=await api('/api/exams/'+id+'/answers?_='+Date.now(),{cache:'no-store'});
        const stats=examCompletionStats(review.questions||[]);
        resultPercent=stats.overallPercent;
        correctQuestions=stats.correct;
        totalQuestions=stats.total;
        waitingQuestions=Number(stats.waiting||0);
      }catch(e){console.warn('Could not load correct-answer result percentage:',e.message);}
      S.examResult={...d,percent:resultPercent,correctQuestions,totalQuestions,waiting:waitingQuestions,examId:id,auto:false};
      S.view='exam-result';render();window.scrollTo({top:0,behavior:'smooth'});
    }
  }catch(x){
    if(/already submitted|no longer editable|time is over|submitted automatically|exam is closed/i.test(String(x?.message||''))){S.examRun=null;await loadStudentExamAnswers(id);return}
    if(/exam is locked/i.test(x.message)){S.examRun={id,locked:true,lockMessage:x.message};S.view='exam-locked';render();window.scrollTo({top:0,behavior:'smooth'});return}
    toast(x.message);
    if(submitBtn)submitBtn.disabled=false;
  }finally{
    window.examSubmitInProgress=false;
  }
}
function examUnavailableV(){
  const r=S.examRun||{};
  const message=r.lockMessage||'This exam is closed or already active on another device.';
  const isDevice= /another device/i.test(message);
  return title(isDevice?'Exam Already Open':'Exam Closed',isDevice?'This attempt is active on another device.':'This exam cannot be opened right now.',`<button class="btn ghost" onclick="go('exams')">← Back to Exams</button>`)+
  '<div class="exam-locked-page"><div class="exam-locked-card"><div class="exam-lock-icon">'+icon('lock')+'</div><span class="eyebrow">EXAM UNAVAILABLE</span><h2>'+ (isDevice?'Exam Already Open':'Exam Closed') +'</h2><p class="muted">'+esc(message)+'</p><div class="exam-locked-note">You cannot start or submit this exam while it is closed. If you believe this is a mistake, contact your Teacher.</div><button class="btn primary" onclick="go(\'exams\')">Back to Exams</button></div></div>';
}
function examLockedV(){
  const r=S.examRun||{};
  return title('Exam Locked','Your exam was locked because you left the exam screen.',`<button class="btn ghost" onclick="go('exams')">← Back to Exams</button>`)+
  '<div class="exam-locked-page"><div class="exam-locked-card"><div class="exam-lock-icon">'+icon('lock')+'</div><span class="eyebrow">EXAM LOCKED</span><h2>Exam Locked</h2><p class="muted">'+esc(r.lockMessage||'Leaving the exam screen was detected. Please contact your Teacher to unlock this attempt.')+'</p><div class="exam-locked-note">Your answers were not deleted. A Teacher can unlock this attempt from Submissions.</div><button class="btn primary" onclick="go(\'exams\')">Back to Exams</button></div></div>';
}
async function loadStudentExamAnswers(id){
  try{const d=await api('/api/exams/'+id+'/answers?_='+Date.now(),{cache:'no-store'});S.examAnswers={...d,examId:id};S.view='exam-answers';render();window.scrollTo({top:0,behavior:'smooth'});}catch(e){toast(e.message)}
}
function examAnswersLoop(id){
  clearInterval(window.examAnswersTimer);
  if(!S.me||S.view!=='exam-answers'||!id)return;
  const sync=async()=>{
    try{
      const d=await api('/api/exams/'+id+'/answers?_='+Date.now(),{cache:'no-store'});
      const before=JSON.stringify(S.examAnswers?.questions||[]);
      const after=JSON.stringify(d.questions||[]);
      if(before!==after||Number(S.examAnswers?.score)!==Number(d.score)){
        S.examAnswers={...d,examId:id};
        render();
      }
    }catch{}
  };
  let missingAttemptNotified=false;
  const check=async()=>{
    try{
      await sync();
    }catch{}
  };
  // The answers endpoint returns 404 when this student has no submitted attempt.
  // Stop polling in that case instead of spamming the console every 3 seconds.
  const originalApi=api;
  window.examAnswersTimer=null;
}
function examResultV(){
  const r=S.examResult||{};
  const waiting=Number(r.waiting||0);
  return title('Exam Result','Your submission has been recorded.','<button class="btn ghost" onclick="go(\'results\')">← My results</button>')+
  '<div class="exam-result-page"><div class="score-wrap"><div class="score-ring'+(waiting?' waiting':'')+'" style="--score:'+Number(r.percent||0)+'"><svg viewBox="0 0 120 120"><circle class="score-bg" cx="60" cy="60" r="50"></circle>'+(waiting?'':'<circle class="score-value" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="'+Number(r.percent||0)+' 100"></circle>')+'</svg><div class="score-number'+(waiting?' waiting':'')+'">'+(waiting?'Waiting For Correct<small>Not graded yet</small>':Number(r.percent||0)+'%<small>'+(r.correctQuestions!==null&&r.correctQuestions!==undefined?r.correctQuestions+' / '+r.totalQuestions+' correct':'Overall correct answers')+'</small>')+'</div></div><h2>Submitted successfully</h2><p class="muted">'+(r.auto?'Auto-submitted because the time limit ended.':'Your exam has been submitted.')+'</p>'+(waiting?'<p class="waiting-note">'+waiting+' answer'+(waiting===1?' is':'s are')+' waiting for your teacher to correct. Your grade updates by itself once they do.</p>':'')+'<div class="exam-result-actions"><button class="btn primary" onclick="loadStudentExamAnswers('+Number(r.examId)+')">View Answers</button><button class="btn ghost" onclick="go(\'results\')">My results</button></div></div></div>';
}
function examCompletionStats(questions){
  const qs=Array.isArray(questions)?questions:[];
  const answered=q=>String(q?.answer_text??'').trim().length>0||Number(q?.image_size_bytes||0)>0;
  const isObjective=q=>{
    const type=String(q?.question_type||'').trim().toUpperCase().replace(/[\\s-]+/g,'_');
    return type==='MCQ'||type.includes('MULTIPLE_CHOICE')||type==='TRUE_FALSE'||type==='TRUE/FALSE'||type==='TF'||type==='T/F';
  };
  const objective=qs.filter(isObjective);
  const answeredObjective=objective.filter(answered).length;
  const answeredAll=qs.filter(answered).length;
  const correct=qs.filter(q=>q.is_correct===true||Number(q.is_correct)===1).length;
  const objectiveCorrect=objective.filter(q=>q.is_correct===true||Number(q.is_correct)===1).length;
  const waiting=qs.filter(q=>{const type=String(q?.question_type||'').toUpperCase();return (type==='SHORT'||type==='LONG')&&Number(q?.graded)!==1}).length;
  return {
    correct,total:qs.length,waiting,
    objectiveCorrect,objectiveTotal:objective.length,
    objectiveAnswered:answeredObjective,
    objectivePercent:objective.length?Math.round(objectiveCorrect/objective.length*100):0,
    answeredAll,totalAll:qs.length,
    overallPercent:qs.length?Math.round(correct/qs.length*100):0
  };
}
function examAnswersV(){
  const r=S.examAnswers||{},qs=r.questions||[],stats=examCompletionStats(qs),ar=S.lang==='ar';
  const waitingCount=Number(stats.waiting||0);
  return title('View Answers','Review what you submitted and what was marked correct or incorrect.',`<button class="btn ghost" onclick="go('exams')">← Back</button>`)+
  '<div class="exam-answers-summary"><div><b>'+stats.overallPercent+'%</b><span>'+(waitingCount?'Correct so far':'Overall correct answers')+' ('+stats.correct+' / '+stats.total+')</span></div><div><b>'+(waitingCount?'Waiting For Correct':Number(r.percent||0)+'%')+'</b><span>'+(waitingCount?'Not graded yet':'Points Score ('+Number(r.score||r.attempt?.score||0)+' / '+Number(r.total||0)+' points)')+'</span></div><div><b>'+stats.correct+' / '+stats.total+'</b><span>Correct questions</span></div><div><b>'+stats.objectivePercent+'%</b><span>MCQ & T/F completion ('+stats.objectiveCorrect+' / '+stats.objectiveTotal+')</span></div>'+(waitingCount?'<div class="summary-waiting"><b>'+waitingCount+'</b><span>Waiting For Correct</span></div>':'')+'</div>'+
  '<div class="exam-answer-review-list">'+qs.map((q,i)=>{
    const type=q.question_type==='TRUE_FALSE'?'TRUE/FALSE':(q.question_type||'MCQ');
    const manual=q.question_type==='SHORT'||q.question_type==='LONG';
    const pending=Number(q.graded)!==1;
    const state=pending?'pending':(q.is_correct?'correct':'incorrect');
    const status=pending?(manual?'Waiting For Correct':'Not graded'):(q.is_correct?'✓ Correct':'✕ Incorrect');
    const answerToShow=manual?(pending?'Waiting for your teacher to correct this answer':(q.teacher_correct_answer||'Correct — no correction needed')):(q.correct_answer||q.auto_correct_answer||'Correct answer was not saved');
    return '<article class="exam-answer-review '+state+'"><div class="head"><div><div class="exam-question-meta"><span class="question-number">Question '+(i+1)+'</span><span class="badge exam-type-badge">'+esc(type)+'</span></div><h3>'+esc(q.question_text)+'</h3></div><span class="answer-status">'+status+'</span></div><div class="answer-review-grid"><div class="answer-review-box"><small>Your answer</small><p>'+esc(q.answer_text||((q.question_type==='LONG'&&Number(q.image_size_bytes)>0)?'Photo answer attached':'No answer'))+'</p>'+(q.question_type==='LONG'&&Number(q.image_size_bytes)>0?'<img class="exam-review-photo" src="'+API+'/api/exams/'+Number(r.examId)+'/questions/'+q.id+'/image" alt="Your submitted answer">':'')+'</div><div class="answer-review-box"><small>'+((!manual)?'Correct answer':'Teacher answer')+'</small><p>'+esc(answerToShow)+'</p></div></div></article>';
  }).join('')+'</div>';
}
function startExamTeacherRefresh(examId,attemptId=null){
  clearInterval(window.examTeacherRefreshTimer);
  window.examTeacherRefreshTimer=null;
}
async function refreshExamReviewLive(){
  const current=S.examReview;if(!current||S.view!=='exam-review')return;
  try{
    if(current.detail){
      const d=await api('/api/admin/exams/'+current.examId+'/submissions/'+current.detail.attempt?.id,{cache:'no-store'});
      if(JSON.stringify(d)!==JSON.stringify(S.examReview?.detail)){
        S.examReview={examId:current.examId,detail:d};
        const root=$('#content');if(root)morphHtml(root,examReviewV());
      }
    }else{
      const d=await api('/api/admin/exams/'+current.examId+'/submissions',{cache:'no-store'});
      const next=d.submissions||[];
      if(JSON.stringify(next)!==JSON.stringify(S.examReview?.submissions||[])){
        S.examReview={examId:current.examId,submissions:next};
        const root=$('#content');if(root)morphHtml(root,examReviewV());
      }
    }
  }catch(e){console.warn('Live exam review update failed:',e.message)}
}
async function refreshExamAnswersLive(){
  const id=Number(S.examAnswers?.examId);if(!id||S.view!=='exam-answers')return;
  try{
    const d=await api('/api/exams/'+id+'/answers',{cache:'no-store'});
    const before=JSON.stringify(S.examAnswers?.questions||[]);
    const after=JSON.stringify(d.questions||[]);
    if(before!==after||Number(S.examAnswers?.score)!==Number(d.score)){
      S.examAnswers={...d,examId:id};
      const root=$('#content');if(root)morphHtml(root,examAnswersV());
    }
  }catch(e){console.warn('Live exam answers update failed:',e.message)}
}
async function submissions(id){try{clearInterval(window.examTeacherRefreshTimer);const d=await api('/api/admin/exams/'+id+'/submissions');S.examReview={examId:id,submissions:d.submissions||[]};S.view='exam-review';render();startExamTeacherRefresh(id);}catch(e){toast(e.message)}}
async function openExamSubmission(examId,attemptId){try{clearInterval(window.examTeacherRefreshTimer);const d=await api('/api/admin/exams/'+examId+'/submissions/'+attemptId);S.examReview={examId,detail:d};S.view='exam-review';render();startExamTeacherRefresh(examId,attemptId);}catch(e){toast(e.message)}}
function unlockExamAttempt(examId,attemptId){
  if(!confirm('Unlock this exam attempt for the student?'))return;
  api('/api/admin/exams/'+examId+'/submissions/'+attemptId+'/unlock',{method:'POST'}).then(()=>{toast('Exam unlocked');openExamSubmission(examId,attemptId)}).catch(e=>toast(e.message));
}
function examGradeModal(examId,attemptId,qid){
  const q=(S.examReview?.detail?.questions||[]).find(x=>Number(x.id)===Number(qid)); if(!q)return toast('Question not found');
  modal('<div class="exam-grade-modal"><div class="modalhead"><div><span class="eyebrow">MANUAL GRADING</span><h2>Grade Answer</h2></div><button class="close" onclick="b4Close()">×</button></div><p class="muted">Choose whether the student answer is correct. If it is incorrect, enter the correct answer so the student can see it.</p><div class="grade-answer-preview"><small>Student answer</small><div>'+esc(q.answer_text||'No answer')+'</div></div><div class="grade-actions"><button class="btn grade-correct" onclick="gradeExamAnswer('+examId+','+attemptId+','+q.id+',true)">✓ Correct</button><button class="btn grade-wrong" onclick="examWrongAnswerModal('+examId+','+attemptId+','+q.id+')">✕ Incorrect</button></div></div>');
}
function examWrongAnswerModal(examId,attemptId,qid){
  modal('<div class="exam-grade-modal"><div class="modalhead"><div><span class="eyebrow">MANUAL GRADING</span><h2>Correct Answer</h2></div><button class="close" onclick="b4Close()">×</button></div><p class="muted">Write the correct answer. This will be shown to the student.</p><form class="form" onsubmit="submitWrongGrade(event,'+examId+','+attemptId+','+qid+')"><textarea id="gradeCorrectAnswer" rows="6" dir="auto" required placeholder="Write the correct answer…"></textarea><button class="btn grade-wrong" type="submit">Save as Incorrect</button></form></div>');
}
async function gradeExamAnswer(examId,attemptId,qid,correct,correctAnswer=''){
  try{await api('/api/admin/exams/'+examId+'/submissions/'+attemptId+'/questions/'+qid,{method:'PATCH',body:JSON.stringify({correct,correctAnswer})});b4Close();const d=await api('/api/admin/exams/'+examId+'/submissions/'+attemptId);S.examReview={examId,detail:d};render();toast(correct?'Answer marked correct ✓':'Answer marked incorrect ✓')}catch(e){toast(e.message)}
}
async function submitWrongGrade(e,examId,attemptId,qid){e.preventDefault();const answer=$('#gradeCorrectAnswer')?.value.trim()||'';if(!answer)return toast('Write the correct answer');await gradeExamAnswer(examId,attemptId,qid,false,answer)}
async function unlockExamSubmission(examId,attemptId){
  if(!await confirmAction('Unlock this exam for the student? The student will receive a fresh attempt timer.'))return;
  try{
    await api('/api/admin/exams/'+examId+'/submissions/'+attemptId+'/unlock',{method:'POST',body:JSON.stringify({})});
    toast('Exam unlocked ✓');
    const d=await api('/api/admin/exams/'+examId+'/submissions/'+attemptId);
    S.examReview={examId,detail:d};
    render();
  }catch(e){toast(e.message)}
}
function examReviewV(){
  const r=S.examReview||{};
  if(r.detail){
    const d=r.detail,examId=Number(r.examId||0),attemptId=Number(d.attempt?.id||0);
    const securityEventNames={SCREENSHOT_ATTEMPT:'Screenshot attempt',SCREENSHOT_KEY_DETECTED:'Screenshot shortcut detected',APP_SWITCH_OR_CAPTURE:'Exam tab/browser hidden (exact cause unavailable)',FULLSCREEN_EXIT:'Full Screen exited',WINDOW_RESIZED:'Window size changed',PAGE_CLOSED_OR_RELOADED:'Exam page closed or reloaded',LEFT_EXAM:'Left exam screen'};
    const securityEventsHTML=(d.securityEvents||[]).length?'<div class="card exam-security-log"><div class="head"><h3>Exam Security Log</h3><span class="badge">'+(d.securityEvents||[]).length+' events</span></div>'+d.securityEvents.map(ev=>'<div class="item"><div class="grow"><b>'+esc(securityEventNames[ev.event_type]||ev.event_type||'Security event')+'</b><small class="muted">'+esc(ev.source||'Automatic detection')+' • '+esc(examSecurityTime(ev.created_at))+'</small></div><span class="badge screenshot-warning">Recorded</span></div>').join('')+'</div>':'<div class="card exam-security-log"><div class="head"><h3>Exam Security Log</h3></div><p class="muted">No security events were recorded for this attempt.</p></div>';
    const reviewStats=examCompletionStats(d.questions);
    return title('Submission review','Answers submitted by '+esc(d.attempt?.display_name||'Student'),`<button class="btn ghost" onclick="go('exams')">← Back</button>`+(d.attempt?.status==='LOCKED'&&joinClockLeft(d.attempt?.remaining_ms)?'<span class="badge warn">'+(S.lang==='ar'?'متجمد · باقي ':'Frozen · ')+joinClockLeft(d.attempt.remaining_ms)+(S.lang==='ar'?'':' left')+'</span>':'')+(d.attempt?.status==='LOCKED'?'<button class="btn primary" onclick="unlockExamSubmission('+examId+','+attemptId+')">'+icon('unlock')+' Unlock</button>':'')+(Number(S.me?.is_super_admin)===1?'<button class="btn danger" onclick="deleteExamSubmission('+examId+','+attemptId+')">Delete Submission</button>':''))+
    '<div class="grid c4 review-summary"><div class="card"><small>Student</small><b>'+esc(d.attempt?.display_name||'—')+'</b>'+(Number(d.attempt?.screenshot_attempts||0)>0?'<span class="badge screenshot-warning">'+icon('warning')+' Screenshot attempts: '+Number(d.attempt.screenshot_attempts)+'</span>':'')+'</div><div class="card"><small>Overall correct answers</small><b>'+reviewStats.overallPercent+'%</b><small>'+reviewStats.correct+' / '+reviewStats.total+' correct</small></div><div class="card"><small>Points Score</small><b>'+Number(d.percent||0)+'%</b><small>'+Number(d.attempt?.score||0)+' / '+Number(d.total||0)+' points</small></div><div class="card"><small>Correct Questions</small><b>'+reviewStats.correct+' / '+reviewStats.total+'</b></div><div class="card"><small>MCQ & T/F completion</small><b>'+reviewStats.objectivePercent+'%</b><small>'+reviewStats.objectiveCorrect+' / '+reviewStats.objectiveTotal+' correct</small></div></div>'+
    securityEventsHTML+
    '<div class="grid review-questions">'+(d.questions||[]).map((q,i)=>{
      const manual=q.question_type==='SHORT'||q.question_type==='LONG';
      const pending=q.is_correct===null||q.is_correct===undefined;
      const type=q.question_type==='TRUE_FALSE'?'TRUE/FALSE':(q.question_type||'MCQ');
      const answer=manual?(pending?'Awaiting teacher grading':(q.teacher_correct_answer||'Correct — no correction needed')):(q.correct_answer||q.auto_correct_answer||'Correct answer was not saved');
      const result=pending?'• Awaiting teacher grading':(q.is_correct?'✓ Correct':'✕ Incorrect')+' • '+Number(q.points_awarded||0)+' / '+Number(q.points||0);
      return '<article class="card review-question"><div class="head"><div class="exam-question-meta"><span class="question-number">Question '+(i+1)+'</span><span class="badge exam-type-badge">'+esc(type)+'</span></div></div><h3>'+esc(q.question_text)+'</h3><div class="answer-block"><small>Student answer</small><p>'+esc(q.answer_text||((q.question_type==='LONG'&&Number(q.image_size_bytes)>0)?'Photo answer attached':'No answer'))+'</p>'+(q.question_type==='LONG'&&Number(q.image_size_bytes)>0?'<div class="exam-review-photo-wrap"><a class="exam-review-photo-open" href="'+API+'/api/admin/exams/'+examId+'/submissions/'+attemptId+'/questions/'+q.id+'/image" target="_blank" rel="noopener">↗ Open full image</a><a class="exam-review-photo-link" href="'+API+'/api/admin/exams/'+examId+'/submissions/'+attemptId+'/questions/'+q.id+'/image" target="_blank" rel="noopener" aria-label="Open student answer image"><img class="exam-review-photo" src="'+API+'/api/admin/exams/'+examId+'/submissions/'+attemptId+'/questions/'+q.id+'/image" alt="Student handwritten answer" loading="lazy" decoding="async"></a></div>':'')+'</div><div class="answer-block"><small>Correct answer</small><p>'+esc(answer)+'</p></div>'+ (manual?'<div class="manual-grade-panel"><div class="answer-result '+(pending?'not-graded':(q.is_correct?'correct':'incorrect'))+'">'+result+'</div><button class="btn primary" onclick="examGradeModal('+examId+','+attemptId+','+q.id+')">Grade Answer</button></div>':'<div class="answer-result '+(q.is_correct?'correct':'incorrect')+'">'+(q.is_correct?'✓ Correct':'✕ Incorrect')+' • '+Number(q.points_awarded||0)+' / '+Number(q.points||0)+'</div>')+'</article>';
    }).join('')+'</div>';;
  }
  return title('Exam submissions','Choose a student to review their full answers.',`<button class="btn ghost" onclick="go('exams')">← Back</button>`)+
  '<div class="grid review-submissions">'+(r.submissions||[]).map(x=>'<article class="card review-student"><button class="review-student-main" onclick="openExamSubmission('+r.examId+','+x.id+')"><div><b>'+esc(x.display_name)+'</b><small>'+esc(x.status||'')+'</small>'+(joinClockLeft(x.remaining_ms)?'<span class="badge '+(x.status==='LOCKED'?'warn':'live')+'">'+(S.lang==='ar'?(x.status==='LOCKED'?'متجمد · باقي ':'شغال · باقي '):(x.status==='LOCKED'?'Frozen · ':'Running · '))+joinClockLeft(x.remaining_ms)+(S.lang==='ar'?'':' left')+'</span>':'')+(Number(x.screenshot_attempts||0)>0?'<span class="badge screenshot-warning">'+icon('warning')+' Screenshot attempts: '+Number(x.screenshot_attempts)+'</span>':'')+(Number(x.security_event_count||0)>0?'<span class="badge screenshot-warning">'+icon('warning')+' Security events: '+Number(x.security_event_count)+'</span>':'')+'</div><span class="badge">'+Number(x.correct_percent||0)+'%</span></button>'+(x.status==='LOCKED'?'<button class="btn primary review-unlock" onclick="unlockExamSubmission('+r.examId+','+x.id+')">'+icon('unlock')+' Unlock</button>':'')+(Number(S.me?.is_super_admin)===1?'<button class="btn danger" onclick="deleteExamSubmission('+r.examId+','+x.id+')">Delete Submission</button>':'')+'</article>').join('')||'<div class="card empty">No submissions yet.</div>'+'</div>';
}

async function deleteExamSubmission(examId,attemptId){
  if(Number(S.me?.is_super_admin)!==1)return toast('Only Super Admin can delete submissions');
  if(!await confirmAction('Permanently delete this student submission and its saved answers? This cannot be undone.'))return;
  try{
    await api('/api/admin/exams/'+examId+'/submissions/'+attemptId,{method:'DELETE'});
    toast('Submission deleted ✓');
    const d=await api('/api/admin/exams/'+examId+'/submissions?_='+Date.now(),{cache:'no-store'});
    S.examReview={examId,submissions:d.submissions||[]};
    render();
    startExamTeacherRefresh(examId);
  }catch(e){toast(e.message)}
}

async function delAPI(path,msg){if(!await confirmAction('Are you sure?'))return;try{await api(path,{method:'DELETE'});await loadData();render();toast(msg+' ✓')}catch(e){toast(e.message)}}


// The colour the device reported when the page loaded. Some phones (Android
// webviews, Chrome in some in-app browsers) answer "light" first and only then
// report the real dark setting, which used to repaint the site dark under the
// owner's hands a second after it opened. The device is read once per load, so
// an explicit Light or Dark never changes by itself, and System follows the
// phone at the next load instead of mid-session.
let deviceThemeAtLoad=null;
function deviceTheme(){
  if(!deviceThemeAtLoad)deviceThemeAtLoad=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  return deviceThemeAtLoad;
}
function resolvedTheme(){return S.theme==='system'?deviceTheme():(S.theme==='dark'?'dark':'light')}
function applyTheme(){
  const t=resolvedTheme();
  document.documentElement.dataset.theme=t;
  document.documentElement.classList.toggle('dark',t==='dark');
  render();
}
function setTheme(mode){
  S.theme=['dark','light','system'].includes(mode)?mode:'light';
  localStorage.b4Theme=S.theme;
  // Choosing System re-reads the phone now; choosing Light or Dark is final.
  deviceThemeAtLoad=null;
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.startViewTransition(()=>applyTheme())}else applyTheme();
  // The snow colour comes from the theme, so pick it up again after a switch.
  setTimeout(()=>{if(snowCanvas)snowResize()},60);
}
function toggleTheme(){setTheme(resolvedTheme()==='dark'?'light':'dark')}
// No live listener on the device colour scheme: switching the phone to dark at
// sunset must not flip a page that is already open. A reload picks it up.
function setLang(lang){
  S.lang=lang==='ar'?'ar':'en';
  localStorage.b4Lang=S.lang;
  document.documentElement.lang=S.lang;
  document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';
  // The static shell (sidebar, dock, tab labels) is translated in place, so a
  // switch back to English would leave it Arabic. Reload with the new language
  // saved instead: the view is restored and every screen renders in one language.
  try{window.b4SaveView?.(S.view)}catch{}
  location.reload();
}
function toggleLang(){setLang(S.lang==='ar'?'en':'ar')}
function commandCenter(){modal('<div class="modalhead"><div><span class="eyebrow">امتحني شكرا</span><h2>More</h2></div><button class="close" onclick="b4Close()">×</button></div><div class="more-menu"><button class="more-option" onclick="b4Close();go(\'exams\')"><span class="more-icon">⌁</span><span><b>Exam Center</b><small>Exams, submissions and results</small></span><i>›</i></button>'+(S.me?'<button class="more-option" onclick="b4Close();go(\'results\')"><span class="more-icon">◎</span><span><b>My results</b><small>Exams you sat and your grades</small></span><i>›</i></button>':'')+'<button class="more-option" onclick="b4Close();go(\'reportBug\')"><span class="more-icon">⚑</span><span><b>Report bug</b><small>Tell us what went wrong</small></span><i>›</i></button><button class="more-option" onclick="b4Close();go(\'suggestions\')"><span class="more-icon">＋</span><span><b>Suggestions</b><small>Tell us what to improve</small></span><i>›</i></button><button class="more-option" onclick="b4Close();go(\'developers\')"><span class="more-icon">⌘</span><span><b>Developers</b><small>The people behind the site</small></span><i>›</i></button><button class="more-option" onclick="b4Close();go(\'settings\')"><span class="more-icon">'+icon('gear')+'</span><span><b>Settings</b><small>Account and preferences</small></span><i>›</i></button>'+(S.me?'<button class="more-option" onclick="b4Close();logout()"><span class="more-icon">'+icon('logout')+'</span><span><b>Log out</b><small>End this session</small></span><i>›</i></button>':'')+'</div>')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)go(b.dataset.v)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.view==='exam-run'){window.examTimerTick?.();window.pqTimerTick?.();}});
function setupMobileDockAutoHide(){
  let lastY=window.scrollY||0;
  let ticking=false;
  const update=()=>{
    ticking=false;
    if(window.innerWidth>800)return;
    const dock=document.querySelector('.mobile-dock');
    if(!dock)return;
    const side=document.querySelector('#side');
    if(side?.classList.contains('open')){
      dock.classList.add('dock-hidden');
      lastY=window.scrollY||0;
      return;
    }
    const y=window.scrollY||0;
    const nearTop=y<40;
    const nearBottom=(window.innerHeight+y)>=document.documentElement.scrollHeight-80;
    if(nearTop || nearBottom || y<lastY) dock.classList.remove('dock-hidden');
    else if(y>lastY+8) dock.classList.add('dock-hidden');
    lastY=y;
  };
  window.addEventListener('scroll',()=>{
    if(!ticking){ticking=true;requestAnimationFrame(update)}
  },{passive:true});
  window.addEventListener('resize',update);
  update();
}

window.addEventListener('beforeunload',()=>clearInterval(window.examTimer));
document.addEventListener('DOMContentLoaded',async()=>{
handleGoogleResult();handleResetLink();const params=new URLSearchParams(location.search);const route=b4ReadRoute(location.pathname);const requestedView=params.get('view')||route.view;const requestedId=Number(params.get('id')||route.id||0);const requestedExamId=Number(params.get('exam')||route.examId||((requestedView==='exams')?requestedId:0)||0);if(requestedExamId){const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete('exam');cleanUrl.searchParams.delete('view');cleanUrl.searchParams.delete('id');history.replaceState(history.state||{},'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash)}const restoredView=window.b4RestoreView?.();if(['home','join','exams','results','reportBug','suggestions','developers','admin','settings','admin:accounts','admin:exams','admin:submissions','admin:activity','admin:reports','admin:suggestions','admin:developers','admin:whatsapp','admin:visitors','admin:devvisits','admin:wamsgs','teacher:exam-logs','exam-builder'].includes(requestedView))S.view=requestedView;else if(restoredView)S.view=restoredView;if(S.view==='subject'&&requestedId)S.subjectId=requestedId;
// Establish the current page as the starting point, then restore prior in-app views on browser Back.
history.replaceState({...(history.state||{}),b4View:S.view},'',location.href);
window.addEventListener('popstate',event=>{
  if($('#back')?.classList.contains('show')){const backToLogin=!!window.b4SignupReturnToLogin;window.b4SignupReturnToLogin=false;close(true);if(backToLogin)loginModal();return}
  const route=b4ReadRoute(location.pathname);
  const target=typeof event.state?.b4View==='string'?event.state.b4View:route.view;
  if(typeof target!=='string')return;
  if(target==='subject'&&route.id)S.subjectId=route.id;
  if(S.view==='exam-run'&&target!=='exam-run'&&isExamCameraCaptureActive()){
    history.pushState({...(history.state||{}),b4View:'exam-run'},'',location.href);
    return;
  }
  if(S.view==='exam-run'&&target!=='exam-run'&&!window.examExitAllowed)lockActiveExam('LEFT_EXAM');
  window.b4HandlingPopState=true;
  try{S.view=target;window.b4SaveView?.(target);render();window.scrollTo({top:0,behavior:'smooth'});}
  finally{window.b4HandlingPopState=false;}
});
setupMobileDockAutoHide();document.documentElement.dataset.theme=resolvedTheme();if(S.lang==='ar')applyArabicUiTranslations(document.body);document.documentElement.classList.toggle('dark',resolvedTheme()==='dark');{const devBtn=$('#developersBtn');if(devBtn)devBtn.onclick=e=>{if(e&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0))return;e.preventDefault();go('developers')}}$('#settingsBtn').onclick=e=>{if(e&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0))return;e.preventDefault();go('settings')};$('#mobile').onclick=()=>$('#side').classList.toggle('open');document.addEventListener('click',e=>{if(window.innerWidth<=800){const side=$('#side');if(side?.classList.contains('open')&&!side.contains(e.target)&&!e.target.closest('#mobile'))side.classList.remove('open')}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&window.innerWidth<=800)$('#side')?.classList.remove('open')});const bellBtn=$('#bell');if(bellBtn)bellBtn.onclick=openNotifications;const alertsBtn=$('#mobileAlerts');if(alertsBtn)alertsBtn.onclick=openNotifications;$('#profile').onclick=()=>S.me?go('settings'):loginModal();try{trackVisitor()}catch(e){}await loadMe();if(!S.me&&params.get('signin')==='1'){window.b4NextAfterLogin=params.get('next')||'';loginModal()}syncSiteClock();setInterval(syncSiteClock,60000);if(route&&route.view==='join'&&route.code)joinLookup(route.code);});


/* ===== PREMIUM CUSTOM CURSOR ===== */
(function(){
  if(!window.matchMedia||!window.matchMedia('(pointer:fine)').matches)return;

  const ring=document.createElement('div');
  const dot=document.createElement('div');
  const trail=document.createElement('div');
  ring.className='b4-cursor-ring';
  dot.className='b4-cursor-dot';
  trail.className='b4-cursor-trail';
  document.body.append(ring,trail,dot);

  let x=-100,y=-100,rx=-100,ry=-100,tx=-100,ty=-100;
  let inside=false,raf=0,scrollTimer=0;

  const setPos=(el,px,py)=>{
    el.style.transform=`translate3d(${px}px,${py}px,0)`;
  };

  const frame=()=>{
    rx+=(x-rx)*.28;
    ry+=(y-ry)*.28;
    tx+=(x-tx)*.12;
    ty+=(y-ty)*.12;

    setPos(ring,rx,ry);
    setPos(dot,x,y);
    setPos(trail,tx,ty);
    raf=requestAnimationFrame(frame);
  };

  const isScrollbar=e=>{
    const el=document.elementFromPoint(e.clientX,e.clientY);
    if(!el)return false;
    let n=el;
    while(n&&n!==document.body){
      const r=n.getBoundingClientRect();
      if(n.scrollHeight>n.clientHeight+2 && e.clientX>=r.right-10 && e.clientX<=r.right+2)return true;
      if(n.scrollWidth>n.clientWidth+2 && e.clientY>=r.bottom-10 && e.clientY<=r.bottom+2)return true;
      n=n.parentElement;
    }
    return false;
  };

  const update=e=>{
    x=e.clientX;
    y=e.clientY;
    if(!inside){
      inside=true;
      rx=tx=x;
      ry=ty=y;
      document.body.classList.add('b4-cursor-ready');
    }

    const target=e.target?.closest?.('button,a,[role="button"],input,textarea,select,label,.clickable');
    const overScrollbar=isScrollbar(e);

    /* Native scrollbar cursors cannot always be styled by ::-webkit-scrollbar,
       so keep the document in cursor:none mode while the pointer is over it. */
    document.documentElement.classList.toggle('b4-no-native-cursor',overScrollbar);

    /* Scrollbar behaves like a normal interactive/hover target. */
    document.body.classList.toggle('b4-cursor-hover',!!target||overScrollbar);
  };

  const enter=e=>{
    inside=true;
    x=rx=tx=e.clientX;
    y=ry=ty=e.clientY;
    document.body.classList.remove('b4-cursor-out');
    document.body.classList.add('b4-cursor-ready');
    update(e);
  };

  const leave=e=>{
    inside=false;
    document.documentElement.classList.remove('b4-no-native-cursor');
    document.body.classList.remove('b4-cursor-ready','b4-cursor-hover','b4-cursor-click','b4-cursor-scroll');
    document.body.classList.add('b4-cursor-out');
  };

  document.addEventListener('pointerenter',enter,{passive:true});
  document.addEventListener('pointermove',update,{passive:true});
  document.addEventListener('pointerleave',leave,{passive:true});

  /* Wheel scrolling changes the cursor into a vertical scrolling shape. */
  document.addEventListener('wheel',()=>{
    document.body.classList.add('b4-cursor-scroll');
    clearTimeout(scrollTimer);
    scrollTimer=setTimeout(()=>document.body.classList.remove('b4-cursor-scroll'),480);
  },{passive:true});

  document.addEventListener('pointerdown',()=>{
    document.body.classList.add('b4-cursor-click');
    clearTimeout(window.__b4CursorClick);
    window.__b4CursorClick=setTimeout(()=>document.body.classList.remove('b4-cursor-click'),220);
  },{passive:true});

  window.addEventListener('blur',()=>{
    inside=false;
    document.body.classList.remove('b4-cursor-ready','b4-cursor-hover','b4-cursor-click','b4-cursor-scroll');
    document.body.classList.add('b4-cursor-out');
  });

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      document.documentElement.classList.remove('b4-no-native-cursor');
      document.body.classList.remove('b4-cursor-ready','b4-cursor-hover','b4-cursor-click','b4-cursor-scroll');
      document.body.classList.add('b4-cursor-out');
    }else{
      document.body.classList.add('b4-cursor-out');
    }
  });

  frame();
})();

/* ===== CUSTOM NAV SCROLLBAR ===== */
(function(){
  const init=()=>{
    const nav=document.querySelector('nav#nav');
    if(!nav||nav.dataset.customScrollbar==='1')return;
    nav.dataset.customScrollbar='1';

    const bar=document.createElement('div');
    const thumb=document.createElement('div');
    bar.className='b4-custom-scrollbar';
    thumb.className='b4-custom-scrollbar-thumb';
    bar.appendChild(thumb);
    nav.appendChild(bar);

    let dragging=false,offset=0;

    const update=()=>{
      const max=nav.scrollHeight-nav.clientHeight;
      if(max<=1){bar.classList.remove('visible');return}
      bar.classList.add('visible');
      const h=bar.clientHeight;
      const min=28;
      const th=Math.max(min,(nav.clientHeight/nav.scrollHeight)*h);
      const travel=Math.max(1,h-th);
      const top=(nav.scrollTop/max)*travel;
      thumb.style.height=th+'px';
      thumb.style.transform=`translate3d(0,${top}px,0)`;
    };

    const start=e=>{
      dragging=true;
      const r=thumb.getBoundingClientRect();
      offset=e.clientY-r.top;
      document.body.classList.add('b4-cursor-scrollbar-drag');
      e.preventDefault();
    };

    const move=e=>{
      if(!dragging)return;
      const r=bar.getBoundingClientRect();
      const th=thumb.offsetHeight;
      const travel=Math.max(1,r.height-th);
      const pos=Math.max(0,Math.min(travel,e.clientY-r.top-offset));
      const max=nav.scrollHeight-nav.clientHeight;
      nav.scrollTop=(pos/travel)*max;
    };

    const stop=()=>{
      if(!dragging)return;
      dragging=false;
      document.body.classList.remove('b4-cursor-scrollbar-drag');
    };

    thumb.addEventListener('pointerdown',start);
    document.addEventListener('pointermove',move,{passive:false});
    document.addEventListener('pointerup',stop,{passive:true});
    nav.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update,{passive:true});

    bar.addEventListener('pointerdown',e=>{
      if(e.target===thumb)return;
      const r=bar.getBoundingClientRect();
      const max=nav.scrollHeight-nav.clientHeight;
      nav.scrollTop=Math.max(0,Math.min(max,((e.clientY-r.top)/r.height)*nav.scrollHeight-nav.clientHeight/2));
    });

    update();
    new MutationObserver(update).observe(nav,{childList:true,subtree:true});
  };

  init();
  new MutationObserver(init).observe(document.body,{childList:true,subtree:true});
})();

/* ===== FORCE NATIVE POINTER OFF ===== */
(function(){
  if(!window.matchMedia || !window.matchMedia('(pointer:fine)').matches)return;
  const style=document.createElement('style');
  style.id='b4-force-no-native-pointer';
  style.textContent=`
    html,html *,body,body *{cursor:none!important}
    ::-webkit-scrollbar,::-webkit-scrollbar-thumb,::-webkit-scrollbar-track{cursor:none!important}
  `;
  document.head.appendChild(style);
  document.documentElement.style.cursor='none';
  document.body.style.cursor='none';
})();

/* ===== TRANSPARENT NATIVE POINTER FALLBACK ===== */
(function(){
  if(!window.matchMedia||!window.matchMedia('(pointer:fine)').matches)return;
  const transparentCursor="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='transparent'/%3E%3C/svg%3E\") 0 0, none";
  const apply=()=>{
    document.documentElement.style.setProperty('cursor',transparentCursor,'important');
    document.body.style.setProperty('cursor',transparentCursor,'important');
  };
  apply();
  new MutationObserver(apply).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class']});
})();


/* ===== FINAL CURSOR EDGE FIX ===== */
(function(){
  if(!window.matchMedia || !window.matchMedia('(pointer:fine)').matches)return;

  const setup=()=>{
    const nav=document.querySelector('nav#nav');
    if(!nav || nav.dataset.edgeDragFix==='1')return;
    nav.dataset.edgeDragFix='1';

    let dragging=false;
    let startY=0;
    let startScroll=0;

    const isRightEdge=e=>{
      const r=nav.getBoundingClientRect();
      return e.clientX>=r.right-18 && e.clientX<=r.right+2 &&
             e.clientY>=r.top && e.clientY<=r.bottom;
    };

    nav.addEventListener('pointerdown',e=>{
      if(!isRightEdge(e))return;
      dragging=true;
      startY=e.clientY;
      startScroll=nav.scrollTop;
      nav.setPointerCapture?.(e.pointerId);
      document.body.classList.add('b4-cursor-scrollbar-drag');
      e.preventDefault();
    },{passive:false});

    nav.addEventListener('pointermove',e=>{
      if(!dragging)return;
      const max=Math.max(0,nav.scrollHeight-nav.clientHeight);
      const track=Math.max(1,nav.clientHeight);
      nav.scrollTop=Math.max(0,Math.min(max,startScroll+((e.clientY-startY)/track)*nav.scrollHeight));
      e.preventDefault();
    },{passive:false});

    const stop=()=>{
      if(!dragging)return;
      dragging=false;
      document.body.classList.remove('b4-cursor-scrollbar-drag');
    };
    nav.addEventListener('pointerup',stop,{passive:true});
    nav.addEventListener('pointercancel',stop,{passive:true});
    window.addEventListener('blur',stop,{passive:true});
  };

  setup();
  new MutationObserver(setup).observe(document.body,{childList:true,subtree:true});
})();


/* ===== HARD TRANSPARENT POINTER FIX V2 ===== */
(function(){
  if(!window.matchMedia || !window.matchMedia('(pointer:fine)').matches)return;
  const transparent='url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=") 0 0, auto';
  const force=()=>{
    document.documentElement.style.setProperty('cursor',transparent,'important');
    document.body.style.setProperty('cursor',transparent,'important');
  };
  force();
  window.addEventListener('pageshow',force,{passive:true});
  window.addEventListener('focus',force,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)force()},{passive:true});
})();


/* ===== B4 FULL CUSTOM PICKERS: CALENDAR, TIME, SELECTS ===== */
(function(){
  const $one=(root,sel)=>root.querySelector(sel);
  const pad=n=>String(n).padStart(2,'0');
  // Preserve uncommitted edits when the picker or its parent form is closed.
  const pickerDrafts=new Map();
  const draftKey=input=>input.id||input.name||input.dataset.b4DraftKey||(input.dataset.b4DraftKey='picker-'+Math.random().toString(36).slice(2));
  const hour12=h=>h%12||12;
  const from12=(h,pm)=>(h%12)+(pm?12:0);
  const isRTL=()=>document.documentElement.dir==='rtl'||document.body.classList.contains('ar');
  const theme=()=>document.documentElement.dataset.theme||document.body.dataset.theme||(document.documentElement.classList.contains('dark')||document.body.classList.contains('dark')?'dark':'light');
  const monthNames=()=>new Intl.DateTimeFormat(S.lang==='ar'?'ar-EG':'en-US',{month:'long'}); 
  const dateLabel=(iso,withTime)=>{
    if(!iso)return S.lang==='ar'?'اختار التاريخ':'Choose date';
    const d=new Date(iso.length===10?iso+'T12:00:00':iso);
    if(Number.isNaN(d.getTime()))return iso;
    const date=new Intl.DateTimeFormat(S.lang==='ar'?'ar-EG':'en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(d);
    return withTime?date+' · '+hour12(d.getHours())+':'+pad(d.getMinutes())+' '+(d.getHours()>=12?'PM':'AM'):date;
  };
  const timeLabel=iso=>{
    if(!iso)return S.lang==='ar'?'اختار الوقت':'Choose time';
    const p=iso.split(':'),h=Number(p[0]||0);return hour12(h)+':'+(p[1]||'00')+' '+(h>=12?'PM':'AM');
  };
  function emit(input){
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function removePopup(){document.querySelectorAll('.b4-picker-popover,.b4-select-menu').forEach(x=>x.remove());document.querySelectorAll('.b4-picker-open,.b4-select-open').forEach(x=>x.classList.remove('b4-picker-open','b4-select-open'));}
  function positionPopup(pop,anchor){
    const r=anchor.getBoundingClientRect(),gap=8;
    pop.style.visibility='hidden';pop.style.removeProperty('display');
    const w=Math.min(Math.max(pop.offsetWidth,260),window.innerWidth-24);
    pop.style.width=w+'px';
    const h=pop.offsetHeight;
    let left=Math.max(12,Math.min(window.innerWidth-w-12,isRTL()?r.right-w:r.left));
    let top=r.bottom+gap;
    if(top+h>window.innerHeight-12&&r.top-h-gap>12)top=r.top-h-gap;
    top=Math.max(12,Math.min(top,window.innerHeight-h-12));
    pop.style.left=left+'px';pop.style.top=top+'px';pop.style.visibility='visible';
  }
  function enhanceDate(input){
    if(input.dataset.b4Picker==='1')return;
    const type=input.type;
    if(!['date','datetime-local','time'].includes(type))return;
    input.dataset.b4Picker='1';input.dataset.b4NativeType=type;
    const wrap=document.createElement('div');wrap.className='b4-date-wrap';wrap.dataset.kind=type;
    input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
    input.classList.add('b4-date-source');
    input.setAttribute('aria-hidden','true');input.tabIndex=-1;
    const button=document.createElement('button');button.type='button';button.className='b4-date-trigger';button.setAttribute('aria-haspopup','dialog');
    button.innerHTML='<span class="b4-date-icon" aria-hidden="true">'+(type==='time'?'◷':'▦')+'</span><span class="b4-date-value"></span><span class="b4-date-chevron">⌄</span>';
    wrap.appendChild(button);
    const valueNode=button.querySelector('.b4-date-value');
    const refresh=()=>{valueNode.textContent=type==='time'?timeLabel(input.value):dateLabel(input.value,type==='datetime-local');button.classList.toggle('is-empty',!input.value);button.setAttribute('aria-label',valueNode.textContent)};
    refresh();
    input.addEventListener('change',refresh);
    const close=()=>{document.querySelectorAll('.b4-picker-popover').forEach(x=>x.remove());button.classList.remove('b4-picker-open')};
    button.addEventListener('click',()=>{
      const existing=document.querySelector('.b4-picker-popover');
      if(existing&&button.classList.contains('b4-picker-open')){close();return}
      removePopup();button.classList.add('b4-picker-open');
      const current=input.value||'',key=draftKey(input),saved=pickerDrafts.get(key);
      let date=current?(type==='time'?new Date():new Date(current.length===10?current+'T12:00:00':current)):new Date();
      if(Number.isNaN(date.getTime()))date=new Date();
      let year=saved?.year??date.getFullYear(),month=saved?.month??date.getMonth(),selectedDate=saved?.selectedDate??(current?(type==='time'?'':current.slice(0,10)):(type==='datetime-local'?date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate()):''));
      let hour=saved?.hour??(current&&type!=='date'?Number((type==='time'?current:current.slice(11,16)).slice(0,2)):date.getHours());
      let minute=saved?.minute??(current&&type!=='date'?Number((type==='time'?current:current.slice(11,16)).slice(3,5)):Math.ceil(date.getMinutes()/5)*5%60);
      const saveDraft=()=>pickerDrafts.set(key,{year,month,selectedDate,hour,minute});
      const pop=document.createElement('div');pop.className='b4-picker-popover';pop.setAttribute('role','dialog');pop.setAttribute('aria-label',type==='time'?'Time picker':'Date and time picker');pop.addEventListener('click',e=>e.stopPropagation());
      const render=()=>{
        const first=new Date(year,month,1),start=first.getDay(),days=new Date(year,month+1,0).getDate();
        const week=S.lang==='ar'?['ح','ن','ث','ر','خ','ج','س']:['Su','Mo','Tu','We','Th','Fr','Sa'];
        const title=new Intl.DateTimeFormat(S.lang==='ar'?'ar-EG':'en-US',{month:'long',year:'numeric'}).format(first);
        const calendar=type==='time'?'':('<div class="b4-cal-head"><button type="button" class="b4-cal-nav year-nav" data-year="-1" aria-label="Previous year">«</button><button type="button" class="b4-cal-nav" data-month="-1" aria-label="Previous month"><span aria-hidden="true">‹</span></button><b>'+title+'</b><button type="button" class="b4-cal-nav" data-month="1" aria-label="Next month"><span aria-hidden="true">›</span></button><button type="button" class="b4-cal-nav year-nav" data-year="1" aria-label="Next year">»</button></div><div class="b4-cal-week">'+week.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="b4-cal-days">'+Array.from({length:42},(_,i)=>{const day=i-start+1;if(day<1||day>days)return '<span class="b4-cal-blank"></span>';const iso=year+'-'+pad(month+1)+'-'+pad(day);return '<button type="button" class="b4-cal-day'+(iso===selectedDate?' selected':'')+(iso===new Date().getFullYear()+'-'+pad(new Date().getMonth()+1)+'-'+pad(new Date().getDate())?' today':'')+'" data-day="'+iso+'">'+day+'</button>'}).join('')+'</div>');
        const time=(type==='date'?'':'<div class="b4-time-block"><div class="b4-time-title">'+(S.lang==='ar'?'الوقت':'Time')+'</div><div class="b4-time-controls"><div class="b4-time-unit"><button type="button" data-time="hour" data-step="1" aria-label="Increase hour"><span aria-hidden="true">▲</span></button><input aria-label="Hour" class="b4-time-hour" type="number" min="1" max="12" value="'+pad(hour12(hour))+'"><button type="button" data-time="hour" data-step="-1" aria-label="Decrease hour"><span aria-hidden="true">▼</span></button></div><span class="b4-time-colon">:</span><div class="b4-time-unit"><button type="button" data-time="minute" data-step="5" aria-label="Increase minute"><span aria-hidden="true">▲</span></button><input aria-label="Minute" class="b4-time-minute" type="number" min="0" max="59" step="1" value="'+pad(minute)+'"><button type="button" data-time="minute" data-step="-5" aria-label="Decrease minute"><span aria-hidden="true">▼</span></button></div><button type="button" class="b4-time-ampm" aria-label="Toggle AM or PM">'+(hour>=12?'PM':'AM')+'</button></div></div>');
        pop.innerHTML=calendar+time+'<div class="b4-picker-actions"><button type="button" class="b4-picker-clear">'+(S.lang==='ar'?'مسح':'Clear')+'</button><span></span><button type="button" class="b4-picker-today">'+(S.lang==='ar'?'الآن':'Now')+'</button><button type="button" class="b4-picker-done">'+(S.lang==='ar'?'تم':'Done')+'</button></div>';
        pop.querySelectorAll('[data-month]').forEach(b=>b.addEventListener('click',()=>{month+=Number(b.dataset.month);if(month<0){month=11;year--}if(month>11){month=0;year++}saveDraft();render()}));
        pop.querySelectorAll('[data-year]').forEach(b=>b.addEventListener('click',()=>{year+=Number(b.dataset.year);saveDraft();render()}));
        pop.querySelectorAll('[data-day]').forEach(b=>b.addEventListener('click',()=>{selectedDate=b.dataset.day;saveDraft();if(type==='date'){input.value=selectedDate;pickerDrafts.delete(key);emit(input);close()}else{pop.querySelectorAll('[data-day]').forEach(x=>x.classList.toggle('selected',x===b))}}));
        pop.querySelectorAll('[data-time]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.time,step=Number(b.dataset.step);if(k==='hour')hour=(hour+step+24)%24;else minute=(minute+step+60)%60;saveDraft();render()}));
        pop.querySelector('.b4-time-hour')?.addEventListener('change',e=>{const v=Math.max(1,Math.min(12,Number(e.target.value)||12));hour=from12(v,hour>=12);e.target.value=pad(v);saveDraft()});
        pop.querySelector('.b4-time-minute')?.addEventListener('change',e=>{minute=Math.max(0,Math.min(59,Number(e.target.value)||0));e.target.value=pad(minute);saveDraft()});
        pop.querySelector('.b4-time-ampm')?.addEventListener('click',()=>{hour=(hour+12)%24;saveDraft();render()});
        pop.querySelector('.b4-picker-clear').addEventListener('click',()=>{input.value='';pickerDrafts.delete(key);emit(input);close()});
        pop.querySelector('.b4-picker-today').addEventListener('click',()=>{const now=new Date();year=now.getFullYear();month=now.getMonth();selectedDate=year+'-'+pad(month+1)+'-'+pad(now.getDate());hour=now.getHours();minute=now.getMinutes();saveDraft();if(type==='date'){input.value=selectedDate;pickerDrafts.delete(key);emit(input);close()}else{render()}});
        pop.querySelector('.b4-picker-done').addEventListener('click',()=>{
          if(type==='time')input.value=pad(hour)+':'+pad(minute);
          else if(type==='datetime-local')input.value=(selectedDate||year+'-'+pad(month+1)+'-'+pad(date.getDate()))+'T'+pad(hour)+':'+pad(minute);
          pickerDrafts.delete(key);emit(input);close();
        });
      };
      document.body.appendChild(pop);render();positionPopup(pop,button);
    });
    input.addEventListener('input',refresh);
  }
  function enhanceNumberInput(input){
    if(input.dataset.b4Number==='1'||input.type!=='number')return;
    input.dataset.b4Number='1';
    const wrap=document.createElement('div');wrap.className='b4-number-wrap';
    input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);input.classList.add('b4-number-source');
    const controls=document.createElement('span');controls.className='b4-number-controls';
    controls.innerHTML='<button type="button" class="b4-number-step" data-step="1" aria-label="Increase value"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 12 5-5 5 5"/></svg></button><button type="button" class="b4-number-step" data-step="-1" aria-label="Decrease value"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg></button>';
    wrap.appendChild(controls);
    controls.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();if(input.disabled||input.readOnly)return;
      const step=Number(input.step)>0?Number(input.step):1;
      const min=input.min!==''?Number(input.min):-Infinity,max=input.max!==''?Number(input.max):Infinity;
      let value=input.value===''?(btn.dataset.step==='1'?(Number.isFinite(min)?min:0):(Number.isFinite(max)?max:0)):Number(input.value);
      value=Math.max(min,Math.min(max,value+Number(btn.dataset.step)*step));
      const decimals=(String(input.step).split('.')[1]||'').length;
      input.value=String(Number(value.toFixed(Math.min(8,decimals+2))));
      emit(input);sync();
    }));
    const sync=()=>{controls.querySelectorAll('button').forEach(b=>b.disabled=input.disabled||input.readOnly||(b.dataset.step==='-1'&&input.value!==''&&Number(input.value)<=Number(input.min||-Infinity))||(b.dataset.step==='1'&&input.value!==''&&Number(input.value)>=Number(input.max||Infinity)))};
    input.addEventListener('input',sync);input.addEventListener('change',sync);sync();
  }
  function enhanceSelect(select){
    if(select.dataset.b4Select==='1'||select.multiple||select.size>1)return;
    select.dataset.b4Select='1';
    const wrap=document.createElement('div');wrap.className='b4-select-wrap';
    select.parentNode.insertBefore(wrap,select);wrap.appendChild(select);select.classList.add('b4-select-source');
    const button=document.createElement('button');button.type='button';button.className='b4-select-trigger';button.setAttribute('aria-haspopup','listbox');
    button.innerHTML='<span class="b4-select-label"></span><span class="b4-select-chevron">⌄</span>';wrap.appendChild(button);
    const label=button.querySelector('.b4-select-label');
    const refresh=()=>{const o=select.options[select.selectedIndex];const txt=o?o.textContent.trim():(S.lang==='ar'?'اختار':'Choose');const iso=o&&o.dataset?o.dataset.iso:'';label.innerHTML=iso?(flagImg(iso)+countryNamesHTML(o,'trigger')):('<span>'+esc(txt)+'</span>');button.classList.toggle('is-empty',!select.value);button.disabled=select.disabled;wrap.hidden=select.hidden;};
    refresh();select.addEventListener('change',refresh);
    button.addEventListener('click',()=>{
      const old=document.querySelector('.b4-select-menu');if(old&&button.classList.contains('b4-select-open')){removePopup();return}
      removePopup();
      const menu=document.createElement('div');menu.className='b4-select-menu';menu.setAttribute('role','listbox');menu.addEventListener('click',e=>e.stopPropagation());
      const build=()=>{
        menu.innerHTML='';
        const many=select.options.length>25;
        let searchInput=null;
        if(many){
          const bar=document.createElement('div');bar.className='b4-select-searchbar';
          searchInput=document.createElement('input');searchInput.type='search';searchInput.className='b4-select-search';
          searchInput.placeholder=(S.lang==='ar'?'ابحث…':'Search…');searchInput.setAttribute('aria-label',searchInput.placeholder);
          bar.appendChild(searchInput);menu.appendChild(bar);
        }
        const list=document.createElement('div');list.className='b4-select-list';menu.appendChild(list);
        Array.from(select.options).forEach((o,i)=>{
          if(o.hidden)return;
          const opt=document.createElement('button');opt.type='button';opt.className='b4-select-option'+(o.selected?' selected':'')+(o.disabled?' disabled':'');
          const optIso=o.dataset&&o.dataset.iso;
          opt.innerHTML=optIso?(flagImg(optIso)+countryNamesHTML(o,'row')):('<span>'+esc(o.textContent.trim())+'</span>');
          opt.disabled=o.disabled;opt.setAttribute('role','option');opt.setAttribute('aria-selected',o.selected?'true':'false');
          // Search matches the Arabic and English names, the country code and the dial code ("مصر", "egy", "eg" and "20" all work).
          opt.dataset.q=optIso?countrySearchText(o):String(o.textContent||'').toLowerCase();
          opt.addEventListener('click',()=>{select.selectedIndex=i;emit(select);removePopup();button.focus()});list.appendChild(opt);
        });
        if(searchInput){
          searchInput.addEventListener('input',()=>{
            const q=normCountrySearch(searchInput.value).replace(/^\+/,'');
            let first=null;
            list.querySelectorAll('.b4-select-option').forEach(b=>{
              const hay=String(b.dataset.q||'');
              const hit=!q||hay.includes(q)||hay.replace(/\+/g,'').includes(q);
              b.hidden=!hit;
              if(hit&&!first&&!b.classList.contains('selected'))first=b;
            });
            if(first)list.scrollTop=Math.max(0,first.offsetTop-list.clientHeight/2+first.offsetHeight/2);
          });
          setTimeout(()=>searchInput.focus(),30);
        }
      };
      build();document.body.appendChild(menu);menu.classList.add('b4-select-menu');positionPopup(menu,button);button.classList.add('b4-select-open');
      const selRow=menu.querySelector('.b4-select-option.selected');const listEl=menu.querySelector('.b4-select-list');
      if(selRow&&listEl){listEl.scrollTop=Math.max(0,selRow.offsetTop-listEl.clientHeight/2+selRow.offsetHeight/2)}
      menu.addEventListener('keydown',e=>{if(e.key==='Escape'){removePopup();button.focus()}});
    });
  }
  function enhanceAll(root=document){
    root.querySelectorAll?.('input[type="date"],input[type="datetime-local"],input[type="time"]').forEach(enhanceDate);
    root.querySelectorAll?.('select').forEach(enhanceSelect);
    root.querySelectorAll?.('input[type="number"]').forEach(enhanceNumberInput);
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('.b4-picker-popover,.b4-date-wrap,.b4-select-menu,.b4-select-wrap'))removePopup();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')removePopup()});
  window.addEventListener('resize',()=>{document.querySelectorAll('.b4-picker-popover,.b4-select-menu').forEach(pop=>{const anchor=document.querySelector('.b4-picker-open,.b4-select-open');if(anchor)positionPopup(pop,anchor)})});
  window.addEventListener('scroll',()=>{document.querySelectorAll('.b4-picker-popover,.b4-select-menu').forEach(pop=>{const anchor=document.querySelector('.b4-picker-open,.b4-select-open');if(anchor)positionPopup(pop,anchor)})},{passive:true,capture:true});
  enhanceAll();
  new MutationObserver(records=>records.forEach(r=>{if(r.type==='attributes'&&r.target.matches?.('select[data-b4-select="1"]')){const w=r.target.closest('.b4-select-wrap');if(w){w.hidden=r.target.hidden;const b=w.querySelector('.b4-select-trigger');if(b)b.disabled=r.target.disabled;}return}r.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches?.('input[type="date"],input[type="datetime-local"],input[type="time"],input[type="number"],select'))enhanceAll(n.parentNode||document);else enhanceAll(n)}})})).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
  window.B4RefreshCustomControls=enhanceAll;
  new MutationObserver(()=>applySuperAdminCrown()).observe(document.body,{childList:true,subtree:true,characterData:true});
})();

// Persist the current B4 view and scroll position through a refresh in the same tab.
(function(){
  const viewKey='b4:current-view';
  const scrollKey='b4:scroll:'+location.pathname+location.search;
  const valid=new Set(['home','join','exams','results','reportBug','suggestions','developers','admin','settings','admin:accounts','admin:exams','admin:submissions','admin:activity','admin:reports','admin:suggestions','admin:developers','admin:whatsapp','admin:visitors','admin:devvisits','admin:wamsgs','teacher:exam-logs']);
  window.b4RestoreView=()=>{try{const saved=sessionStorage.getItem(viewKey);if(saved&&valid.has(saved))return saved}catch(_){}return null};
  window.b4SaveView=view=>{try{if(valid.has(view))sessionStorage.setItem(viewKey,view)}catch(_){}};
  let savedY=null;try{const y=sessionStorage.getItem(scrollKey);if(y!==null)savedY=Number(y)}catch(_){}
  const save=()=>{try{sessionStorage.setItem(scrollKey,String(window.scrollY||window.pageYOffset||0))}catch(_){}};
  window.addEventListener('scroll',save,{passive:true});
  window.addEventListener('pagehide',save);
  window.addEventListener('load',()=>{if(savedY!==null&&Number.isFinite(savedY)){const restore=()=>window.scrollTo(0,savedY);requestAnimationFrame(()=>requestAnimationFrame(restore));setTimeout(restore,180)}},{once:true});
})();


// Public Super Admin identity lets guests and every signed-in account render the same crown.
(async function loadPublicSuperAdminIdentity(){
  try{
    const response=await fetch('/api/public/super-admin',{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)return;
    const data=await response.json();
    window.B4_PUBLIC_SUPER_ADMIN=data.user||null;
    applySuperAdminCrown();
  }catch(error){console.warn('Could not load public Super Admin identity:',error.message)}
})();

/* ===== Winter: snow you can switch off ===== */
// One canvas, a few dozen flakes, drawn only while the tab is visible. The
// choice lives in localStorage so the season can be closed from Settings
// without touching code, and a phone set to reduce motion gets no snow at all.
const WINTER_KEY='b4.winter';
let snowRaf=0,snowCanvas=null,snowCtx=null,snowFlakes=[],snowLast=0,snowDpr=1,snowColor='#fff',snowSprites=[];

// A flake is a real crystal: a hexagonal core, six arms, and side branches on
// two of the three variants. Each size and shape is drawn once into a small
// offscreen canvas, so a frame costs one stamped image per flake instead of
// six strokes, and the drift is exactly what it was.
function snowSprite(color,variant,radius,rot){
  const pad=radius*1.08;
  const scale=snowDpr>1?2:1;              // match the screen so a stamp is never resampled
  const ss=Math.ceil(pad*2*scale);
  const c=document.createElement('canvas');
  c.width=ss;c.height=ss;
  const g=c.getContext('2d');
  g.setTransform(scale,0,0,scale,0,0);
  g.translate(pad,pad);
  g.rotate(rot);
  g.strokeStyle=color;g.fillStyle=color;
  g.lineCap='round';g.lineJoin='round';
  g.lineWidth=Math.max(0.7,radius*0.19);
  const arm=radius*0.94;
  const core=radius*0.42;
  g.beginPath();
  for(let i=0;i<6;i++){
    const a=Math.PI/3*i-Math.PI/2;
    const px=Math.cos(a)*core,py=Math.sin(a)*core;
    i?g.lineTo(px,py):g.moveTo(px,py);
  }
  g.closePath();
  g.fill();
  g.stroke();
  for(let i=0;i<6;i++){
    const a=Math.PI/3*i-Math.PI/2;
    const dx=Math.cos(a),dy=Math.sin(a);
    g.beginPath();
    g.moveTo(dx*core*0.65,dy*core*0.65);
    g.lineTo(dx*arm,dy*arm);
    g.stroke();
    for(const t of variant===0?[0.62]:[0.5,0.76]){
      const bx=dx*arm*t,by=dy*arm*t;
      const bl=arm*(variant===1?0.34:variant===0?0.26:0.22)*(1-t*0.35);
      for(const side of [-1,1]){
        const ba=a+side*Math.PI/3.4;
        g.beginPath();
        g.moveTo(bx,by);
        g.lineTo(bx+Math.cos(ba)*bl,by+Math.sin(ba)*bl);
        g.stroke();
      }
    }
  }
  return {c,pad};
}
function snowSpritesBuild(){
  // A crystal is six-fold symmetric, so turning it in the loop would be work for
  // nothing. Six baked orientations per shape give the variety and cost a frame
  // no more than one stamped image.
  snowSprites=[];
  for(let v=0;v<3;v++){
    const bySize=[];
    for(let r=2.6;r<=5.61;r+=0.75){
      const turns=[];
      for(let k=0;k<6;k++)turns.push(snowSprite(snowColor,v,r,k*Math.PI/18));
      bySize.push(turns);
    }
    snowSprites.push(bySize);
  }
}
function winterOn(){
  // The Christmas atmosphere is gone from the site: no snow, no festive trimmings,
  // and no switch to bring it back. The code stays here for another season.
  return false;
}
function setWinter(value){
  try{localStorage.setItem(WINTER_KEY,value==='on'?'1':'0')}catch(e){}
  winterApply();
  render();
}
function winterApply(){
  const on=winterOn();
  document.body.classList.toggle('winter',on);
  if(!on){
    stopSnow();
    snowCanvas?.remove();snowCanvas=null;
    return;
  }
  if(!snowCanvas){
    snowCanvas=document.createElement('canvas');
    snowCanvas.id='snow';
    snowCanvas.setAttribute('aria-hidden','true');
    document.body.appendChild(snowCanvas);
    snowCtx=snowCanvas.getContext('2d');
    window.addEventListener('resize',snowResize,{passive:true});
  }
  snowResize();
  snowDraw(0);   // one frame straight away, so the snow is there before the first tick
  startSnow();
}
function snowResize(){
  if(!snowCanvas||!snowCtx)return;
  const w=window.innerWidth,h=window.innerHeight;
  snowDpr=Math.min(2,window.devicePixelRatio||1);
  snowCanvas.width=Math.round(w*snowDpr);
  snowCanvas.height=Math.round(h*snowDpr);
  snowCanvas.style.width=w+'px';
  snowCanvas.style.height=h+'px';
  snowCtx.setTransform(snowDpr,0,0,snowDpr,0,0);
  snowColor=getComputedStyle(document.body).getPropertyValue('--snow').trim()||'#ffffff';
  snowSpritesBuild();
  const count=w<520?30:56;
  if(snowFlakes.length!==count){
    snowFlakes=Array.from({length:count},()=>({
      x:Math.random()*w,
      y:Math.random()*h,
      v:Math.floor(Math.random()*3),
      s:Math.floor(Math.random()*5),
      k:Math.floor(Math.random()*6),
      vy:0.25+Math.random()*0.75,
      drift:0.25+Math.random()*0.7,
      phase:Math.random()*Math.PI*2,
      alpha:0.5+Math.random()*0.45
    }));
  }
}
function snowTick(now){
  snowRaf=requestAnimationFrame(snowTick);
  const dt=Math.min(48,now-(snowLast||now));
  snowLast=now;
  snowDraw(dt);
}
function snowDraw(dt){
  if(!snowCtx)return;
  const w=window.innerWidth,h=window.innerHeight;
  snowCtx.clearRect(0,0,w,h);
  const step=dt/16.67;
  for(const f of snowFlakes){
    f.y+=f.vy*step;
    f.phase+=0.012*step;
    f.x+=Math.sin(f.phase)*f.drift*step;
    if(f.y>h+12){f.y=-12;f.x=Math.random()*w}
    if(f.x<-12)f.x=w+12;else if(f.x>w+12)f.x=-12;
    const sp=snowSprites[f.v]&&snowSprites[f.v][f.s]&&snowSprites[f.v][f.s][f.k];
    if(!sp)continue;
    snowCtx.globalAlpha=f.alpha;
    snowCtx.drawImage(sp.c,f.x-sp.pad,f.y-sp.pad,sp.pad*2,sp.pad*2);
  }
  snowCtx.globalAlpha=1;
}
function startSnow(){
  if(snowRaf||!snowCtx)return;
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  snowLast=0;
  snowRaf=requestAnimationFrame(snowTick);
}
function stopSnow(){
  if(snowRaf)cancelAnimationFrame(snowRaf);
  snowRaf=0;
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopSnow();
  else if(snowCanvas)startSnow();
});
winterApply();
