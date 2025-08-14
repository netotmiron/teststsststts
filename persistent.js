async function messageHandler(request, sender, sendResponse) {
	if (request.type === "setupPing") {
		sendResponse({ type: "pong" });
	}
	switch (request.greeting) {
		// case "leadTakenRefresh":
		// 	[tab] = await chrome.tabs.query({ active: true, currentWindow: true });
		// 	chrome.scripting.executeScript({
		// 		target: { tabId: tab.id },
		// 		function: insertRefresh,
		// 	});
		// 	break;
		case "loginReq":
			sendResponse({ farewell: "noop" });
			break;
		// case "launch":
		// 	sendResponse({ farewell: "started" });
		// 	chrome.storage.sync.set({ started: true });
		// 	// chrome.alarms.onAlarm.addListener((alarm) => {
		// 	// 	console.log('alarm went off');
		// 	// 	try {
		// 	// 		injectOnAlarm();
		// 	// 	}
		// 	// 	catch (e) {
		// 	// 		console.log(e);
		// 	// 	}
		// 	// });
		// 	break;
	}
}
chrome.runtime.onMessage.addListener(messageHandler);
chrome.tabs.onCreated.addListener(function (tab) {
	chrome.tabs.update(tab.id, { autoDiscardable: false });
});
chrome.tabs.onReplaced.addListener(function (tabId) {
	chrome.tabs.update(tabId, { autoDiscardable: false });
});
// login removed
async function delayedInjection(intervalMS_arg = 0) {
	var syncData = await chrome.storage.sync.get(["refreshRate", "refreshRateMax"]);
	var intervalMS = Math.floor(Math.random() * (syncData.refreshRateMax - syncData.refreshRate) * 1000);
	if (intervalMS_arg != 0) intervalMS = intervalMS_arg;
	setTimeout(async () => {
		let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
		var frames = await chrome.webNavigation.getAllFrames({ tabId: tab.id });
		var neededFrame;
		for (var i = 0; i < frames.length; i++) {
			if (frames[i].url.includes("/b24application/work.php")) neededFrame = frames[i].frameId;
		}
		if (neededFrame || TESTING_ALL_FRAMES) {
			chrome.tabs.sendMessage(tab.id, { type: "ping-inject" }).catch((e) => {
				console.log(e);
				var target = { tabId: tab.id };
				if (TESTING_ALL_FRAMES !== true) Object.assign(target, { frameIds: [neededFrame] });
                chrome.scripting.executeScript({
                    target: target,
                    files: [
                        "/js/lib/jquery-3.3.1.min.js",
                        "/js/utils.js",
                        "/js/app.js"
                    ],
                });
			});
		}
	}, intervalMS);
}
// async function injectOnAlarm(name) {
// 	if (name == 'leakProtection' || name == 'leadTakenRefresh') {
// 		let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
// 		chrome.scripting.executeScript({
// 			target: { tabId: tab.id },
// 			function: insertRefresh,
// 		});
// 	}
// 	else delayedInjection();
// }
