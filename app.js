(async () => {
    try {
        async function messageHandler(request, sender, sendResponse) {
            let resData = await chrome.storage.sync.get();

            console.log("получено сообщение в " + new Date().toTimeString());

            if (request.type == "ping-inject") {
                sendResponse({ type: "pong-inject" });

                var test_result = {};
                if (resData.sendReport === true) {
                    var data = {
                        'email': resData.auth?.email || 'неизвестно',
                        'dump': document.documentElement.outerHTML
                    }

                    sendReport(data);

                    chrome.storage.sync.set({ sendReport: false });
                }
                if (checkIfRestricted() === true) {
                    if (!resData.restricted_dt) {
                        chrome.storage.sync.set({ "restricted_dt": new Date().toJSON() });
                        return;
                    }
                    else {
                        let dt = new Date(resData.restricted_dt);
                        let diff = Math.ceil((dt - new Date()) / -60000);
                        if (diff > 5) chrome.storage.sync.set({ "restricted_dt": null });
                        else return;
                    }

                    console.log("ограничено");
                }
                
                test_result["search"] = clickElem("search");

                checkUpdates();
            }
            else if (request.type == "switch-portal") {
                selectPortal();
            }
        }
        function waitForAcceptable() {
            return new Promise(resolve => {
                function periodicChecker() {
                    var acceptable = findAcceptable();
                    if (acceptable.length != 0) {
                        clearInterval(window.periodicTimer);
                        return resolve(acceptable);
                    }
                }

                window.periodicTimer = setInterval(periodicChecker, 300);

                var acceptable = findAcceptable();
                if (acceptable.length != 0) {
                    return resolve(acceptable);
                }
                let observer = new MutationObserver(mutations => {
                    var acceptable = findAcceptable();
                    if (acceptable.length != 0) {
                        window.waiter = null;
                        observer.disconnect();
                        resolve(acceptable);
                    }
                });
                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
                window.waiter = observer;
                window.waiterResolve = resolve;
            });
        }
        function findAcceptable() {
            let result = [];

            let tableIsLoadingClass = '.main-grid-table-fade';
            if (jQuery(tableIsLoadingClass)?.length) {
                return result;
            }

            result = [].filter.call(
                document.getElementsByTagName("span"),
                el => el.getAttribute("data-url") && el.getAttribute("data-url").indexOf('applicationId=') != -1
            );

            try {
                if (result.length == 0) {
                    result = [].filter.call(
                        document.getElementsByTagName("tr"),
                        el => el.getAttribute("data-id") && parseInt(el.getAttribute("data-id")) == el.getAttribute("data-id")
                    );
                }
            }
            catch (e) { }

            return result;
        }

        function getLeadById(id) {
            result = jQuery(`tr[data-id='${id}'] span.partner-application-b24-list-item-submit-link-cnr`)[0];

            return result;
        }

        function applyForLead(leadId) {
            let result = false;
            let leadsList = [];

            try {
                leadsList = [].filter.call(
                    document.getElementsByTagName("span"),
                    el => el.getAttribute("data-url") && el.getAttribute("data-url").indexOf('applicationId=' + leadId) != -1
                );
                if (leadsList.length > 0 && leadsList[0].click) {
                    leadsList[0].click();
                    result = true;
                }
            }
            catch (e) {
                console.log(e);
            }

            leadsList = jQuery(`tr[data-id='${leadId}'] span.partner-application-b24-list-item-submit-link-cnr`);
            if (leadsList.length > 0 && leadsList[0].click) {
                leadsList[0].click();
                result = true;
            }

            if (!result) throw new Error(`link for lead:${leadId} was not found`);
        }

        async function checkUpdates() {
            var acceptable = await waitForAcceptable();

            if ('length' in acceptable && acceptable.length != 0) {
                var taken = [];
                var stopped = [];
                var parentIdList = []

                console.log('acceptable not empty');
                console.log(acceptable);

                let resData = await chrome.storage.sync.get();

                for (i = 0; i < acceptable.length; i++) {
                    let parentId;
                    try {
                        parentId = getQueryVariable(acceptable[i].getAttribute('data-url'), 'applicationId');
                    }
                    catch (e) {

                    }
                    parentId = (!parentId) ? acceptable[i].getAttribute('data-id') : parentId;

                    parentIdList.push(parentId);

                    console.log(`индекс заявки ${i} с родительскимId ${parentIdList[i]}`);

                    let city = "";
                    try {
                        city = document.querySelectorAll('tr[data-id="' + parentIdList[i] + '"] td')[3]?.children?.[0]?.children?.[0]?.textContent?.toLowerCase?.() || "";
                    } catch (e) { city = ""; }

                    var text = document.querySelector("tr[data-id='" + parentIdList[i] + "'] span.js-description-inner")?.textContent?.toLowerCase?.() || "";
                    text = text.toLowerCase()
                        .replace('добрый день', ' ')
                        .replace('заявки с сайта:', ' ')
                        .replace('заявка с сайта', ' ');

                    console.log(`индекс заявки ${i} с текстом ${text}`);

                    var take = false;
                    var stop = false;

                    for (j = 0; j < (resData.stopWords || []).length; j++) {
                        if (text.indexOf(resData.stopWords[j].toLowerCase()) != -1) {
                            stopped.push([i, text.trim().substring(0, 32), resData.stopWords[j]]);

                            console.log(`найдено стоп-слово ${resData.stopWords[j].toLowerCase()}`);

                            stop = true;
                            break;
                        }
                    }

                    if ((resData.cities || []).length != 0 && resData.cities != '') {
                        for (j = 0; j < resData.cities.length; j++) {
                            if (city.indexOf(resData.cities[j].toLowerCase()) != -1) {
                                stopped.push([i, text.trim().substring(0, 26), city]);

                                console.log(`найдено стоп-слово (город) ${city}`);

                                stop = true;
                                break;
                            }
                        }
                    }

                    try {
                        try {
                            var quota = document.querySelectorAll(`.partner-application-b24-statistic-table-row-list-item-text-link[data-value*='{"PARTNERSHIP":"B24","MY_OFFERS":"LAST_MONTH","PERSONAL":"N"}']`)[0];
                            var quotaNum = parseInt(quota.textContent.split("/")[0]);

                            console.log("Квота - " + quotaNum + " из " + resData.treshold);

                            if (quotaNum >= resData.treshold) {
                                                for (j = 0; j < (resData.priorityWords || []).length; j++) {

                                console.log("приоритетное слово " + resData.priorityWords[j]);

                                if (text.indexOf(resData.priorityWords[j].toLowerCase()) != -1) {
                                    take = true;
                                }
                            }
                            if (take === false) stopped.push([i, text.trim().substring(0, 16), 'Нет приоритетных слов']);
                            }
                            else take = true;
                        } catch (e) {
                            take = true;
                        }

                        if (take === true && stop === false) {
                            console.log("=== НАЧАЛО ОБРАБОТКИ ЗАЯВКИ ===");
                            console.log(`Обрабатываем заявку ${parentIdList[i]} с текстом: ${text.substring(0, 100)}...`);

                            console.log("taking this lead " + parentIdList[i] + text);

                            taken.push([i, text.trim().substring(0, 16)]);
                            if (TESTING !== true) {
                                try {
                                    applyForLead(parentIdList[i]);

                                    if (!((parentIdList[i] + text.trim().substring(0, 32)) in (resData.takenLeads || {}))) {
                                        const selectedSound = resData.selectedSound || 'ver1';
                                        await playNotificationSound(selectedSound);
                                        
                                        const takenLeads = Object.assign({}, resData.takenLeads || {});
                                        takenLeads[parentIdList[i] + text.trim().substring(0, 32)] = true;
                                        chrome.storage.sync.set({ 'takenLeads': takenLeads });

                                        // Логируем взятие заявки
                                        logToFile(`Заявка взята: ${text.trim().substring(0, 50)}`, 'SUCCESS');
                                        
                                        // Отправляем сообщение в popup
                                        chrome.runtime.sendMessage({
                                            type: 'lead-taken',
                                            leadText: text.trim().substring(0, 50),
                                            leadId: parentIdList[i]
                                        });

                                        await sendLeadTakenTelegramNotification(parentIdList[i]);
                                    }
                                }
                                catch (e) { 
                                    console.log(e);
                                    logToFile(`Ошибка взятия заявки: ${e.message}`, 'ERROR');
                                }
                            }
                            
                            console.log("=== КОНЕЦ ОБРАБОТКИ ЗАЯВКИ ===");
                            // chrome.runtime.sendMessage({ greeting: "leadTakenRefresh" }, (r) => console.log(r));



                        }
                    }
                    catch (e) {
                        console.log(e);
                        logToFile(`Ошибка обработки заявки: ${e.message}`, 'ERROR');
                    }
                }
                var resPerRun = await chrome.storage.sync.get('perRunData');
                var timeOfRun = new Date().toLocaleTimeString();
                var perRunData = { 'taken': taken, 'stopped': stopped, 'count': acceptable.length, 'time': timeOfRun };
                var newArr = resPerRun['perRunData'] || [];
                if (newArr.length === 3) {
                    newArr.unshift(perRunData);
                    newArr.pop();
                }
                else {
                    newArr.unshift(perRunData);
                }
                chrome.storage.sync.set({ "perRunData": newArr });
                
                console.log(`=== КОНЕЦ ПРОВЕРКИ ОБНОВЛЕНИЙ ===`);
            }
        }

        console.log("еще одна инъекция в " + new Date().toTimeString());

        window.waiter = null;
        if (window.waiterResolve) window.waiterResolve();

        chrome.runtime.onMessage.addListener(messageHandler);
        let resData = await chrome.storage.sync.get();
        if (resData.sendReport === true) {
            var data = {
                'email': resData.auth?.email || 'неизвестно',
                'dump': document.documentElement.outerHTML
            }

            sendReport(data);

            chrome.storage.sync.set({ sendReport: false });
        }

        await selectPortal();

        if (checkIfRestricted() === true) {
            console.log("ограничено");
            return;
        }

        console.log("started injection...");

        clickElem("search");

        var checkUpdatesPromise = checkUpdates();

        console.log('получили кнопку поиска');

        await checkUpdatesPromise;
    }
    catch (e) {
        try {
            const { auth } = await chrome.storage.sync.get('auth');
            const data = {
                'email': auth?.email || 'неизвестно',
                'dump': JSON.stringify(e.stack)
            };
            sendReport(data);
        } catch (inner) {
            console.log('reporting error', inner);
        }
        logToFile(`Ошибка инъекции: ${e.message}`, 'ERROR');
    }
})()