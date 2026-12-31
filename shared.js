// Shared by all pages: talking to Google, the fixed lists, and the languages.
var PORTAL = 'https://script.google.com/macros/s/AKfycby3jR8Q3s4dt_ZpjnALmC379OGnDFYxb1j0kDQDLuereeyfR25sItifVgkMLuDI2yiK/exec';

// Runs a function from Code.gs. "omit" leaves out the visitor's own Google sign-in, which otherwise makes Google
// show "Sorry, unable to open the file" to people with several accounts.
function ask(name) {
  return fetch(PORTAL, { method: 'POST', credentials: 'omit', body: JSON.stringify({ f: name, a: Array.from(arguments).slice(1) }) })
    .then(function (r) { return r.json(); })
    .catch(function () { throw new Error('Could not connect. Check your internet connection and try again.'); })
    .then(function (r) { if (r.e !== undefined) throw new Error(r.e); return r.v; });
}

// The last answer, to show something at once while the new one is on its way. store is localStorage or sessionStorage.
function remember(store, name, value) { try { window[store].setItem(name, JSON.stringify(value)); } catch (err) { /* storage blocked */ } }
function recall(store, name) { try { return JSON.parse(window[store].getItem(name)); } catch (err) { return null; } }

// The lists must be the same as in Code.gs.
var PARAMS = new URLSearchParams(location.search);
var DATA = {
  today: new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Edmonton' }), // like 2027-01-05
  key: PARAMS.get('t') || '', code: PARAMS.get('m') || '',
  categories: ['Plumbing / leak', 'Electrical', 'Heating / cooling', 'Elevator problem', 'Elevator booking', 'Doors / locks / security',
    'Cleaning / garbage', 'Parking', 'Noise', 'Question or request', 'Other'],
  statuses: ['Received', 'Scheduled', 'Done'], types: {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif',
    'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/3gpp': '3gp'
  },
  maxFiles: 6, maxBytes: 25 * 1024 * 1024, booking: 'Elevator booking', repairs: ['Plumbing / leak', 'Electrical', 'Heating / cooling', 'Doors / locks / security'],
  visitTimes: ['Any time', 'Morning', 'Afternoon'], reasons: ['Move in', 'Move out', 'Furniture or appliance delivery', 'Other'], maxHours: 4,
  eventCategories: ['Meeting', 'Pest control', 'Alarm or fire test', 'Maintenance or shutoff', 'Elevator', 'Other']
};

// Pages are written in English. This swaps any text found in the list below; elements marked translate="no" are left alone.
var ZH = {
  // Category names, statuses and so on. The emails use the same list in Code.gs.
  'Plumbing / leak': '水管 / 漏水', 'Electrical': '電力', 'Heating / cooling': '暖氣 / 冷氣', 'Elevator': '升降機',
  'Doors / locks / security': '門 / 門鎖 / 保安', 'Cleaning / garbage': '清潔 / 垃圾', 'Parking': '停車場', 'Noise': '噪音',
  'Question or request': '查詢或要求', 'Other': '其他',
  'New': '新個案', 'Received': '已收到', 'Scheduled': '已安排', 'Done': '已完成', 'Reopened': '已重開', 'Approved': '已批准', 'Declined': '不獲批准',
  'Elevator problem': '升降機故障', 'Elevator booking': '預約升降機', 'Elevator booked': '升降機已預約',
  'Move in': '遷入', 'Move out': '遷出', 'Furniture or appliance delivery': '送傢俬或電器',
  'Any time': '任何時間', 'Morning': '上午', 'Afternoon': '下午',
  'Meeting': '會議', 'Pest control': '滅蟲', 'Alarm or fire test': '警鐘或消防測試', 'Maintenance or shutoff': '維修或暫停服務',
  '.': '。',
  'Hong Kong Plaza': '香港花園',
  'Community Portal': '社區平台',
  'Tell the board about a problem in the building, or send a request.': '向業主委員會報告大廈問題，或提出要求。',
  'Fill in the form': '填寫表格',
  'What happens after you send it': '提交後的流程',
  'You get a ticket number.': '你會收到個案編號。',
  'The board gets an email right away.': '業主委員會將即時收到電郵通知。',
  'The board follows up or passes it to the property manager, who may contact you.': '業主委員會將跟進，或轉交物業管理公司，他們可能會與你聯絡。',
  'About you': '你的資料',
  'About the problem or request': '問題或要求詳情',
  'Emergency? Do not use this form.': '緊急情況請勿使用此表格。',
  'Fire or danger to life': '火警或生命危險',
  'Flood, elevator entrapment or other building emergency': '水浸、升降機困人或其他大廈緊急事故',
  'Report a problem or send a request': '報告問題或提出要求',
  'Boxes marked * are required.': '有 * 號的項目必須填寫。',
  'Access code *': '密碼 *',
  'Given to residents and owners by the board.': '由業主委員會提供給住戶及業主。',
  'Unit number *': '單位號碼 *',
  'Your name *': '姓名 *',
  'Email': '電郵',
  'Phone': '電話',
  'Give an email or a phone number, or both.': '請填寫電郵或電話，或兩者都填寫。',
  'Category *': '類別 *',
  'Where is it? *': '地點 *',
  'For example: my kitchen, 3rd floor hallway': '例如：我的廚房、三樓走廊',
  'What is happening? *': '請描述情況 *',
  'Photos or short videos': '相片或短片',
  'Choose photos or videos': '選擇相片或短片',
  'Files chosen:': '已選擇檔案：',
  'Up to 6 files, 25 MB in total. Keep videos to a few seconds.': '最多 6 個檔案，合共不超過 25 MB。短片請以數秒為限。',
  "Your information is collected by the building's board to handle this report, and is shared with the property manager. It is stored with Google, which may keep it outside Canada. For questions, or to see our privacy practices, contact the board at":
    '本大廈業主委員會收集你的資料，以處理此報告，並會將資料提供給物業管理公司。資料儲存於 Google，可能存放在加拿大境外。如有疑問，或想了解我們的私隱措施，請聯絡業主委員會：',
  'Send': '提交',
  'Sending, please keep this page open...': '正在提交，請勿關閉此頁...',
  'Report received': '已收到你的報告',
  'Your ticket number is': '你的個案編號是',
  'Please keep it for your records.': '請保留此編號以作記錄。',
  'Your photos/videos could not be saved. Please email them to the board.': '未能儲存你的相片或短片，請以電郵發送給業主委員會。',
  'That access code is not right. Ask the board for the current code.': '密碼不正確，請向業主委員會查詢現時的密碼。',
  'Please fill in all the required boxes.': '請填寫所有必填項目。',
  'Please fill this in.': '請填寫此項。',
  'Please give an email or a phone number.': '請填寫電郵或電話號碼。',
  'That email address does not look right.': '電郵地址不正確，請檢查。',
  'Please choose a category.': '請選擇類別。',
  'Please attach at most 6 files.': '最多只可附加 6 個檔案。',
  'Only photos and videos can be attached.': '只可附加相片或短片。',
  'One of the files is not a supported photo or video.': '其中一個檔案不是支援的相片或短片格式。',
  'The photos/videos are too large. The limit is 25 MB in total.': '相片或短片太大，合共不可超過 25 MB。',
  'The photos/videos are too large. The limit is 25 MB in total. Try a shorter video.': '相片或短片太大，合共不可超過 25 MB。請嘗試較短的短片。',
  'A file could not be read. Please choose it again.': '未能讀取檔案，請重新選擇。',
  'Could not connect. Check your internet connection and try again.': '未能連線，請檢查網絡連線後再試。',
  'Loading...': '載入中...',
  'Status': '狀態',
  'Category': '類別',
  'Unit': '單位',
  'Location': '地點',
  'Reported': '報告時間',
  'By': '提交人',
  'What was reported': '報告內容',
  'Update this ticket': '更新此個案',
  'Note (optional)': '備註（可不填）',
  'Add note only': '只加備註',
  'Close ticket': '結案',
  'Reopen ticket': '重開個案',
  'This ticket is already closed. Please refresh the page.': '此個案已結案，請重新載入頁面。',
  'This ticket is already open. Please refresh the page.': '此個案已重開，請重新載入頁面。',
  'History': '記錄',
  'No updates yet.': '暫未有更新。',
  'Saving...': '儲存中...',
  'Saved.': '已儲存。',
  'Write a note first.': '請先填寫備註。',
  'Ticket not found.': '找不到此個案。',
  'Download': '下載',
  'This file could not be loaded:': '未能載入檔案：',
  'All tickets': '所有個案',
  'Contact us': '聯絡我們',
  'Building board': '業主委員會',
  'Property management company': '物業管理公司',
  'or': '或',
  'The calendar could not be loaded. Please refresh the page.': '未能載入日曆，請重新整理頁面。',
  'Forward to property manager': '轉交物業管理公司',
  'Forwarded to property manager': '已轉交物業管理公司',
  'Forwarded to the property manager.': '已轉交物業管理公司。',
  'If you forward it, the property manager gets this note too.': '轉交時，物業管理公司亦會收到此備註。',
  'The property manager email is missing in the Settings tab.': 'Settings 分頁未填寫物業管理公司電郵。',
  'Board': '業主委員會',
  'Property manager': '物業管理公司',
  'Board note': '業主委員會備註',
  'Property manager note': '物業管理公司備註',
  'Back to all tickets': '返回所有個案',
  'Ticket': '編號',
  'Calendar': '日曆',
  'What is happening in the building': '大廈日程',
  'Previous month': '上個月',
  'Next month': '下個月',
  'Nothing on the calendar yet.': '日曆暫未有項目。',
  'Show all dates': '顯示所有日期',
  'All day': '全日',
  'Book the elevator': '預約升降機',
  'Reason *': '原因 *',
  'Reason': '原因',
  'Date': '日期',
  'Date *': '日期 *',
  'Start time *': '開始時間 *',
  'How long? *': '需要多久？ *',
  'Choose a time': '請選擇時間',
  'Up to 4 hours. It must be approved first.': '最長 4 小時，須先獲得批准。',
  'Already booked that day:': '當日已有預約：',
  '1 hour': '1 小時', '2 hours': '2 小時', '3 hours': '3 小時', '4 hours': '4 小時',
  'Anything else we should know?': '其他補充資料',
  'When can someone come in?': '何時方便上門維修？',
  'Optional. We will confirm the time with you.': '可不填。我們會與你確認時間。',
  'Time of day': '時段',
  'Please choose a reason.': '請選擇原因。',
  'Please choose a date.': '請選擇日期。',
  'Please choose a start time.': '請選擇開始時間。',
  'Please choose how long.': '請選擇需要多久。',
  'The booking must end by midnight.': '預約必須在午夜前結束。',
  'That time has already passed.': '所選時間已過。',
  'That date has already passed.': '所選日期已過。',
  'The elevator is already booked at that time. Please choose another time.': '該時段升降機已有預約，請選擇其他時間。',
  'Request received': '已收到你的要求',
  'The elevator is not booked yet. We will contact you with the answer.': '升降機尚未預約成功，我們會聯絡你，告知結果。',
  'Requested time': '要求時間',
  'Approve booking': '批准預約',
  'Decline booking': '不批准',
  'If you approve or decline, the resident gets this note by email.': '批准或不批准時，住戶會以電郵收到此備註。',
  'Reopening takes the booking off the calendar.': '重開個案會從日曆移除此預約。',
  'Saved. The resident was not emailed, so please phone them.': '已儲存。未能以電郵通知住戶，請致電通知。',
  'The elevator is already booked at that time. Decline this request or change the calendar first.': '該時段升降機已有預約。請不批准此要求，或先更改日曆。',
  'Coming up': '即將舉行',
  'Add to calendar': '加入日曆',
  'Change this item': '更改此項目',
  'Title *': '標題 *',
  'Category *': '類別 *',
  'Start time': '開始時間',
  'End time': '結束時間',
  'Leave both times empty if it lasts all day.': '如為全日，時間可不填。',
  'Place (optional)': '地點（可不填）',
  'Show to residents': '向住戶公開',
  'Tick this for public notices. If not ticked, only the property manager and the board can see it.': '公告請剔選此項。如不剔選，只有物業管理公司及業主委員會可以看到。',
  'Save changes': '儲存更改',
  'Cancel': '取消',
  'Edit': '更改',
  'Delete': '刪除',
  'Tap again to delete': '再按一次以刪除',
  'Residents can see this': '住戶可以看到',
  'Only the property manager and the board can see this': '只有物業管理公司及業主委員會可以看到',
  'Please give it a title.': '請填寫標題。',
  'The end time must be after the start time.': '結束時間必須在開始時間之後。',
  'Please give an end time, so residents can book the elevator after it.': '請填寫結束時間，讓住戶可預約之後的時段。',
  'That item is no longer on the calendar. Please refresh the page.': '此項目已不在日曆上，請重新載入頁面。',
  'Added.': '已加入。',
  'Deleted.': '已刪除。',
  'Summary': '統計',
  'Open now': '現時未完成',
  'New, not yet received': '新個案，尚未確認',
  'Closed this month': '本月已完成',
  'Average days to close': '平均完成日數',
  'Tickets this year by category': '今年個案（按類別）',
  'No tickets yet this year.': '今年暫未有個案。',
  'Tap a ticket to see it, add a note or close it.': '按個案可查看詳情、加備註或結案。',
  'Open (': '未完成（',
  'Closed (': '已完成（',
  ')': '）',
  'This link no longer works. Ask the board for the current one.': '此連結已失效，請向業主委員會索取新連結。'
};
var CN = {
  // Simplified Chinese, with the words used in Mandarin
  'Plumbing / leak': '水管 / 漏水', 'Electrical': '电力', 'Heating / cooling': '暖气 / 空调', 'Elevator': '电梯',
  'Doors / locks / security': '门 / 门锁 / 安保', 'Cleaning / garbage': '清洁 / 垃圾', 'Parking': '停车场', 'Noise': '噪音',
  'Question or request': '咨询或请求', 'Other': '其他',
  'New': '新工单', 'Received': '已收到', 'Scheduled': '已安排', 'Done': '已完成', 'Reopened': '已重新打开', 'Approved': '已批准', 'Declined': '未获批准',
  'Elevator problem': '电梯故障', 'Elevator booking': '预约电梯', 'Elevator booked': '电梯已预约',
  'Move in': '搬入', 'Move out': '搬出', 'Furniture or appliance delivery': '运送家具或电器',
  'Any time': '任何时间', 'Morning': '上午', 'Afternoon': '下午',
  'Meeting': '会议', 'Pest control': '除虫', 'Alarm or fire test': '警报或消防测试', 'Maintenance or shutoff': '维修或暂停服务',
  '.': '。',
  'Hong Kong Plaza': '香港花园',
  'Community Portal': '社区平台',
  'Tell the board about a problem in the building, or send a request.': '向业主委员会报告大楼问题，或提出请求。',
  'Fill in the form': '填写表格',
  'What happens after you send it': '提交后的流程',
  'You get a ticket number.': '您会收到工单编号。',
  'The board gets an email right away.': '业主委员会将立即收到邮件通知。',
  'The board follows up or passes it to the property manager, who may contact you.': '业主委员会将跟进，或转交物业公司，他们可能会与您联系。',
  'About you': '您的信息',
  'About the problem or request': '问题或请求详情',
  'Emergency? Do not use this form.': '紧急情况请勿使用此表格。',
  'Fire or danger to life': '火警或生命危险',
  'Flood, elevator entrapment or other building emergency': '水淹、电梯困人或其他大楼紧急事故',
  'Report a problem or send a request': '报告问题或提出请求',
  'Boxes marked * are required.': '带 * 号的项目必须填写。',
  'Access code *': '密码 *',
  'Given to residents and owners by the board.': '由业主委员会提供给住户和业主。',
  'Unit number *': '房号 *',
  'Your name *': '姓名 *',
  'Email': '电子邮箱',
  'Phone': '电话',
  'Give an email or a phone number, or both.': '请填写电子邮箱或电话，或两者都填写。',
  'Category *': '类别 *',
  'Where is it? *': '地点 *',
  'For example: my kitchen, 3rd floor hallway': '例如：我的厨房、三楼走廊',
  'What is happening? *': '请描述情况 *',
  'Photos or short videos': '照片或短视频',
  'Choose photos or videos': '选择照片或视频',
  'Files chosen:': '已选择文件：',
  'Up to 6 files, 25 MB in total. Keep videos to a few seconds.': '最多 6 个文件，总共不超过 25 MB。视频请控制在几秒内。',
  "Your information is collected by the building's board to handle this report, and is shared with the property manager. It is stored with Google, which may keep it outside Canada. For questions, or to see our privacy practices, contact the board at":
    '本大楼业主委员会收集您的信息，用于处理此报告，并会将信息提供给物业公司。信息存储在 Google，可能存放在加拿大境外。如有疑问，或想了解我们的隐私措施，请联系业主委员会：',
  'Send': '提交',
  'Sending, please keep this page open...': '正在提交，请勿关闭此页...',
  'Report received': '已收到您的报告',
  'Your ticket number is': '您的工单编号是',
  'Please keep it for your records.': '请保留此编号以备查询。',
  'Your photos/videos could not be saved. Please email them to the board.': '您的照片或视频未能保存，请用邮件发送给业主委员会。',
  'That access code is not right. Ask the board for the current code.': '密码不正确，请向业主委员会询问当前的密码。',
  'Please fill in all the required boxes.': '请填写所有必填项目。',
  'Please fill this in.': '请填写此项。',
  'Please give an email or a phone number.': '请填写电子邮箱或电话号码。',
  'That email address does not look right.': '电子邮箱地址不正确，请检查。',
  'Please choose a category.': '请选择类别。',
  'Please attach at most 6 files.': '最多只能附加 6 个文件。',
  'Only photos and videos can be attached.': '只能附加照片或视频。',
  'One of the files is not a supported photo or video.': '其中一个文件不是支持的照片或视频格式。',
  'The photos/videos are too large. The limit is 25 MB in total.': '照片或视频太大，总共不能超过 25 MB。',
  'The photos/videos are too large. The limit is 25 MB in total. Try a shorter video.': '照片或视频太大，总共不能超过 25 MB。请尝试较短的视频。',
  'A file could not be read. Please choose it again.': '无法读取文件，请重新选择。',
  'Could not connect. Check your internet connection and try again.': '无法连接，请检查网络后重试。',
  'Loading...': '加载中...',
  'Status': '状态',
  'Category': '类别',
  'Unit': '房号',
  'Location': '地点',
  'Reported': '报告时间',
  'By': '提交人',
  'What was reported': '报告内容',
  'Update this ticket': '更新此工单',
  'Note (optional)': '备注（可不填）',
  'Add note only': '只加备注',
  'Close ticket': '关闭工单',
  'Reopen ticket': '重新打开工单',
  'This ticket is already closed. Please refresh the page.': '此工单已关闭，请刷新页面。',
  'This ticket is already open. Please refresh the page.': '此工单已重新打开，请刷新页面。',
  'History': '记录',
  'No updates yet.': '暂无更新。',
  'Saving...': '保存中...',
  'Saved.': '已保存。',
  'Write a note first.': '请先填写备注。',
  'Ticket not found.': '找不到此工单。',
  'Download': '下载',
  'This file could not be loaded:': '无法加载文件：',
  'All tickets': '所有工单',
  'Contact us': '联系我们',
  'Building board': '业主委员会',
  'Property management company': '物业公司',
  'or': '或',
  'The calendar could not be loaded. Please refresh the page.': '无法加载日历，请刷新页面。',
  'Forward to property manager': '转交物业公司',
  'Forwarded to property manager': '已转交物业公司',
  'Forwarded to the property manager.': '已转交物业公司。',
  'If you forward it, the property manager gets this note too.': '转交时，物业公司也会收到此备注。',
  'The property manager email is missing in the Settings tab.': 'Settings 标签页未填写物业公司邮箱。',
  'Board': '业主委员会',
  'Property manager': '物业公司',
  'Board note': '业主委员会备注',
  'Property manager note': '物业公司备注',
  'Back to all tickets': '返回所有工单',
  'Ticket': '编号',
  'Calendar': '日历',
  'What is happening in the building': '大楼日程',
  'Previous month': '上个月',
  'Next month': '下个月',
  'Nothing on the calendar yet.': '日历暂无项目。',
  'Show all dates': '显示所有日期',
  'All day': '全天',
  'Book the elevator': '预约电梯',
  'Reason *': '原因 *',
  'Reason': '原因',
  'Date': '日期',
  'Date *': '日期 *',
  'Start time *': '开始时间 *',
  'How long? *': '需要多久？ *',
  'Choose a time': '请选择时间',
  'Up to 4 hours. It must be approved first.': '最长 4 小时，须先获得批准。',
  'Already booked that day:': '当天已有预约：',
  '1 hour': '1 小时', '2 hours': '2 小时', '3 hours': '3 小时', '4 hours': '4 小时',
  'Anything else we should know?': '其他补充信息',
  'When can someone come in?': '什么时候方便上门维修？',
  'Optional. We will confirm the time with you.': '可不填。我们会与您确认时间。',
  'Time of day': '时段',
  'Please choose a reason.': '请选择原因。',
  'Please choose a date.': '请选择日期。',
  'Please choose a start time.': '请选择开始时间。',
  'Please choose how long.': '请选择需要多久。',
  'The booking must end by midnight.': '预约必须在午夜前结束。',
  'That time has already passed.': '所选时间已过。',
  'That date has already passed.': '所选日期已过。',
  'The elevator is already booked at that time. Please choose another time.': '该时段电梯已有预约，请选择其他时间。',
  'Request received': '已收到您的请求',
  'The elevator is not booked yet. We will contact you with the answer.': '电梯尚未预约成功，我们会联系您，告知结果。',
  'Requested time': '请求时间',
  'Approve booking': '批准预约',
  'Decline booking': '不批准',
  'If you approve or decline, the resident gets this note by email.': '批准或不批准时，住户会通过邮件收到此备注。',
  'Reopening takes the booking off the calendar.': '重新打开工单会从日历中移除此预约。',
  'Saved. The resident was not emailed, so please phone them.': '已保存。未能用邮件通知住户，请打电话通知。',
  'The elevator is already booked at that time. Decline this request or change the calendar first.': '该时段电梯已有预约。请不批准此请求，或先更改日历。',
  'Coming up': '即将到来',
  'Add to calendar': '添加到日历',
  'Change this item': '更改此项目',
  'Title *': '标题 *',
  'Start time': '开始时间',
  'End time': '结束时间',
  'Leave both times empty if it lasts all day.': '如为全天，时间可不填。',
  'Place (optional)': '地点（可不填）',
  'Show to residents': '向住户公开',
  'Tick this for public notices. If not ticked, only the property manager and the board can see it.': '公告请勾选此项。如不勾选，只有物业公司和业主委员会可以看到。',
  'Save changes': '保存更改',
  'Cancel': '取消',
  'Edit': '编辑',
  'Delete': '删除',
  'Tap again to delete': '再按一次以删除',
  'Residents can see this': '住户可以看到',
  'Only the property manager and the board can see this': '只有物业公司和业主委员会可以看到',
  'Please give it a title.': '请填写标题。',
  'The end time must be after the start time.': '结束时间必须在开始时间之后。',
  'Please give an end time, so residents can book the elevator after it.': '请填写结束时间，方便住户预约之后的时段。',
  'That item is no longer on the calendar. Please refresh the page.': '此项目已不在日历上，请刷新页面。',
  'Added.': '已添加。',
  'Deleted.': '已删除。',
  'Summary': '统计',
  'Open now': '目前未完成',
  'New, not yet received': '新工单，尚未确认',
  'Closed this month': '本月已完成',
  'Average days to close': '平均完成天数',
  'Tickets this year by category': '今年工单（按类别）',
  'No tickets yet this year.': '今年暂无工单。',
  'Tap a ticket to see it, add a note or close it.': '点击工单可查看详情、添加备注或关闭工单。',
  'Open (': '未完成（',
  'Closed (': '已完成（',
  ')': '）',
  'This link no longer works. Ask the board for the current one.': '此链接已失效，请向业主委员会索取新链接。'
};
var WORDS = { zh: ZH, cn: CN }, LOCALES = { en: 'en-CA', zh: 'zh-HK', cn: 'zh-CN' };
var lang = PARAMS.get('lang');
if (['en', 'zh', 'cn'].indexOf(lang) < 0) lang = '';
try { lang = lang || localStorage.getItem('lang'); } catch (err) { /* storage blocked: use the browser's language */ }
lang = lang || (/^zh-(cn|sg|my|hans)/i.test(navigator.language) ? 'cn' : /^zh/i.test(navigator.language) ? 'zh' : 'en');

function T(en) {
  if (lang === 'en') return en;
  if (Object.prototype.hasOwnProperty.call(WORDS[lang], en)) return WORDS[lang][en];
  var limit = /^The portal has reached its limit for today\. Please email the board at (.*)\.$/.exec(en);
  return limit ? (lang === 'zh' ? '平台今日已達提交上限，請電郵業主委員會：' : '平台今天已达到提交上限，请发邮件给业主委员会：') + limit[1] : en;
}

// Dates and times in the chosen language: "2027-01-05" and "13:00".
function dateText(date) {
  return new Date(date + 'T12:00').toLocaleDateString(LOCALES[lang], { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}
function clockText(time) {
  var h = Number(time.slice(0, 2)), pm = h % 24 >= 12, clock = (h % 12 || 12) + time.slice(2);
  return lang !== 'en' ? (pm ? '下午' : '上午') + clock : clock + (pm ? ' PM' : ' AM');
}
function rangeText(e) {
  if (e.part) return T(e.part);
  if (!e.start) return T('All day');
  return clockText(e.start) + (e.end ? (lang !== 'en' ? '至' : ' to ') + clockText(e.end) : '');
}
var EVENT_COLORS = { 'Meeting': '#6a4ce2', 'Pest control': '#008a17', 'Alarm or fire test': '#ec4647', 'Maintenance or shutoff': '#f2a600', 'Elevator': '#257de0', 'Other': '#857a73' };
// Chinese uses its own comma.
function comma() { return lang === 'en' ? ', ' : '，'; }
// One calendar item, for the lists: title, date and time, category and place.
function eventItem(e) {
  var li = document.createElement('li'), title = document.createElement('b'), when = document.createElement('span'), what = document.createElement('div');
  li.className = 'item';
  li.style.borderLeftColor = EVENT_COLORS[e.category];
  title.textContent = e.title;
  title.translate = e.title === 'Elevator booked';
  when.textContent = dateText(e.date) + comma() + rangeText(e);
  what.append(e.category);
  if (e.place) { var place = document.createElement('span'); place.translate = false; place.textContent = comma() + e.place; what.append(place); }
  li.append(title, when, what);
  return li;
}

function applyLang() {
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, function (n) {
    if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
    return n.matches('script, style, textarea, [translate="no"]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
  });
  while (walker.nextNode()) {
    var n = walker.currentNode;
    if (n.en === undefined) n.en = n.nodeValue;
    var key = n.en.trim().replace(/\s+/g, ' '), text = key && T(key) !== key ? n.en.replace(n.en.trim(), function () { return T(key); }) : n.en;
    if (n.nodeValue !== text) n.nodeValue = text;
  }
  document.documentElement.lang = { en: 'en', zh: 'zh-Hant-HK', cn: 'zh-Hans-CN' }[lang];
  document.querySelectorAll('#lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === lang); });
}

document.querySelectorAll('#lang button').forEach(function (b) {
  b.onclick = function () {
    lang = b.dataset.lang;
    try { localStorage.setItem('lang', lang); } catch (err) { /* not remembered, still switches */ }
    applyLang();
    document.dispatchEvent(new Event('langchange'));
  };
});
// Also translates anything the page adds later, such as messages and tickets.
new MutationObserver(applyLang).observe(document.body, { childList: true, subtree: true });
applyLang();
