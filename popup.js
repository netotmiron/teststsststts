// Константы для интерфейса
const НАСТРОЙКИ = {
    "textArea": [
        "priorityWords",
        "stopWords",
        "cities"
    ],
    "other": [
        "refreshRate",
        "refreshRateMax",
        "treshold",
        "direction",
        "selectedSound"
    ],
}

// Отслеживание статистики
let статистика = {
    всегоЗаявок: 0,
    взятыхЗаявок: 0,
    пропущенныхЗаявок: 0,
    последнийЗапуск: null
};

// Система логирования
const УРОВНИ_ЛОГА = {
    ИНФО: 'info',
    УСПЕХ: 'success',
    ПРЕДУПРЕЖДЕНИЕ: 'warning',
    ОШИБКА: 'error'
};

// Состояние лога
let isLogCollapsed = false;

function добавитьЛог(сообщение, уровень = УРОВНИ_ЛОГА.ИНФО) {
    const время = new Date().toLocaleTimeString();
    const контейнерЛогов = document.getElementById('log-container');
    const записьЛога = document.createElement('div');
    записьЛога.className = 'log-entry';
    
    записьЛога.innerHTML = `
        <span class="log-time">[${время}]</span>
        <span class="log-${уровень}">${сообщение}</span>
    `;
    
    контейнерЛогов.appendChild(записьЛога);
    контейнерЛогов.scrollTop = контейнерЛогов.scrollHeight;
    
    // Оставляем только последние 20 записей лога
    while (контейнерЛогов.children.length > 20) {
        контейнерЛогов.removeChild(контейнерЛогов.firstChild);
    }
    
    // Также логируем в консоль для отладки
    console.log(`[${время}] ${сообщение}`);
}

// Функция для переключения состояния лога
function toggleLog() {
    const logContainer = document.getElementById('log-container');
    const toggleButton = document.getElementById('toggleLog');
    
    if (!logContainer || !toggleButton) return;
    
    isLogCollapsed = !isLogCollapsed;
    
    if (isLogCollapsed) {
        logContainer.classList.add('collapsed');
        toggleButton.textContent = 'Развернуть';
    } else {
        logContainer.classList.remove('collapsed');
        toggleButton.textContent = 'Свернуть';
    }
    
    // Сохраняем состояние в хранилище
    chrome.storage.sync.set({ logCollapsed: isLogCollapsed });
}

// Функция для загрузки состояния лога
function loadLogState() {
    chrome.storage.sync.get('logCollapsed', function(data) {
        isLogCollapsed = data.logCollapsed || false;
        
        const logContainer = document.getElementById('log-container');
        const toggleButton = document.getElementById('toggleLog');
        
        if (logContainer && toggleButton) {
            if (isLogCollapsed) {
                logContainer.classList.add('collapsed');
                toggleButton.textContent = 'Развернуть';
            } else {
                logContainer.classList.remove('collapsed');
                toggleButton.textContent = 'Свернуть';
            }
        }
    });
}

function обновитьСтатистику() {
    document.getElementById('total-leads').textContent = статистика.всегоЗаявок;
    document.getElementById('taken-leads').textContent = статистика.взятыхЗаявок;
    document.getElementById('skipped-leads').textContent = статистика.пропущенныхЗаявок;
    document.getElementById('last-run').textContent = статистика.последнийЗапуск || '-';
}

function обновитьСтатус(работает) {
    const элементСтатуса = document.getElementById('status');
    const иконкаСтатуса = document.getElementById('status-icon');
    const текстСтатуса = document.getElementById('status-text');
    const кнопкаЗапуска = document.getElementById('launch');
    const кнопкаОстановки = document.getElementById('stop');
    
    if (работает) {
        элементСтатуса.className = 'status-indicator status-running';
        иконкаСтатуса.textContent = '▶️';
        текстСтатуса.textContent = 'Работает';
        кнопкаЗапуска.style.display = 'none';
        кнопкаОстановки.style.display = 'block';
    } else {
        элементСтатуса.className = 'status-indicator status-stopped';
        иконкаСтатуса.textContent = '⏸️';
        текстСтатуса.textContent = 'Остановлено';
        кнопкаЗапуска.style.display = 'block';
        кнопкаОстановки.style.display = 'none';
    }
}

function загрузитьТекстовуюОбласть(idТекстовойОбласти, источник) {
    var элемент = $(`#${idТекстовойОбласти}`)[0];
    var массив = источник[idТекстовойОбласти] || [];
    элемент.value = массив.join('\n');
}

// Загрузить селектор звука
function загрузитьСелекторЗвука(выбранныйЗвук) {
    const селекторЗвука = document.getElementById('selectedSound');
    if (селекторЗвука) {
        селекторЗвука.value = выбранныйЗвук || 'ver1';
    }
}

// Настроить обработчики событий селектора звука
function настроитьСелекторыЗвука() {
    const селекторЗвука = document.getElementById('selectedSound');
    const кнопкаПредпросмотра = document.getElementById('previewSound');
    
    if (селекторЗвука) {
        селекторЗвука.addEventListener('change', function() {
            выбратьЗвук(this.value);
        });
    }
    
    if (кнопкаПредпросмотра) {
        кнопкаПредпросмотра.addEventListener('click', function() {
            const выбранныйЗвук = селекторЗвука ? селекторЗвука.value : 'ver1';
            предпросмотрЗвука(выбранныйЗвук);
        });
    }
}

// Функция выбора звука
function выбратьЗвук(названиеЗвука) {
    // Сохранить в хранилище
    chrome.storage.sync.set({ selectedSound: названиеЗвука });
    
    // Записать изменение в лог
    добавитьЛог(`Звук изменен на: ${названиеЗвука}`, УРОВНИ_ЛОГА.ИНФО);
}

// Функция предпросмотра звука
async function предпросмотрЗвука(названиеЗвука) {
    try {
        const путьЗвука = chrome.runtime.getURL(`notify_${названиеЗвука}.mp3`);
        const аудио = new Audio(путьЗвука);
        аудио.volume = 0.3; // Уменьшить громкость для предпросмотра
        await аудио.play();
    } catch (e) {
        console.log('Ошибка предпросмотра звука:', e);
    }
}

// Загрузить настройки из хранилища
async function загрузитьНастройки() {
    try {
        var res = await chrome.storage.sync.get();
        
        // Загрузить текстовые области
        НАСТРОЙКИ.textArea.forEach((настройка) => загрузитьТекстовуюОбласть(настройка, res));
        
        // Загрузить другие настройки
        НАСТРОЙКИ.other.forEach((настройка) => {
            const элемент = $(`#${настройка}`)[0];
            if (элемент) {
                элемент.value = res[настройка] || "";
            }
        });
        
        // Загрузить селектор звука
        загрузитьСелекторЗвука(res.selectedSound || 'ver1');
        
        // Обновить статус
        обновитьСтатус(res.started === true);
        
        // Загрузить статистику
        if (res.stats) {
            статистика = { ...статистика, ...res.stats };
        }
        обновитьСтатистику();
        
        // Загрузить данные за текущий запуск
        if (res.perRunData) {
            var текст = "";
            for (var j = 0; j < res.perRunData.length; j++) {
                текст += "Запись от : " + res.perRunData[j].time + "\nЗаявок на странице: " + res.perRunData[j].count;
                if (res.perRunData[j].stopped.length != 0) {
                    текст += "\nЗаявки по стоп словам: \n";
                }
                for (var i = 0; i < res.perRunData[j].stopped.length; i++) {
                    текст += "#" + res.perRunData[j].stopped[i][0] + " - " + res.perRunData[j].stopped[i][1] + " | " + res.perRunData[j].stopped[i][2] + "\n";
                }
                if (res.perRunData[j].taken.length != 0) {
                    текст += "\n Взятые заявки: \n";
                }
                for (var i = 0; i < res.perRunData[j].taken.length; i++) {
                    текст += "#" + res.perRunData[j].taken[i][0] + " - " + res.perRunData[j].taken[i][1] + "\n";
                }
            }
            $("#perRunData")[0].value = текст;
        }
        
        добавитьЛог('Настройки загружены', УРОВНИ_ЛОГА.УСПЕХ);
    } catch (error) {
        добавитьЛог('Ошибка загрузки настроек: ' + error.message, УРОВНИ_ЛОГА.ОШИБКА);
    }
}

// Слушатели событий
document.addEventListener('DOMContentLoaded', function() {
    загрузитьНастройки();
    настроитьСелекторыЗвука();
    loadLogState();
    
    // Кнопка запуска
    $("#launch")[0].addEventListener('click', async (e) => {
        e.preventDefault();
        try {
            await chrome.runtime.sendMessage({ greeting: "launch" });
            обновитьСтатус(true);
            статистика.последнийЗапуск = new Date().toLocaleTimeString();
            обновитьСтатистику();
            добавитьЛог('Автоподбор запущен', УРОВНИ_ЛОГА.УСПЕХ);
        } catch (error) {
            добавитьЛог('Ошибка запуска: ' + error.message, УРОВНИ_ЛОГА.ОШИБКА);
        }
    });
    
    // Кнопка остановки
    $("#stop")[0].addEventListener('click', async (e) => {
        e.preventDefault();
        try {
            await chrome.runtime.sendMessage({ greeting: "stop" });
            обновитьСтатус(false);
            добавитьЛог('Автоподбор остановлен', УРОВНИ_ЛОГА.ПРЕДУПРЕЖДЕНИЕ);
        } catch (error) {
            добавитьЛог('Ошибка остановки: ' + error.message, УРОВНИ_ЛОГА.ОШИБКА);
        }
    });
    
    // Кнопка сохранения
    $("#saveButton")[0].addEventListener('click', async (e) => {
        e.preventDefault();
        try {
            await сохранитьНастройки();
            добавитьЛог('Настройки сохранены', УРОВНИ_ЛОГА.УСПЕХ);
        } catch (error) {
            добавитьЛог('Ошибка сохранения: ' + error.message, УРОВНИ_ЛОГА.ОШИБКА);
        }
    });
    
    // Кнопка отправки отчета
    $("#sendReport")[0].addEventListener('click', async (e) => {
        e.preventDefault();
        try {
            chrome.storage.sync.set({"sendReport": true});
            добавитьЛог('Отчет отправлен', УРОВНИ_ЛОГА.ИНФО);
        } catch (error) {
            добавитьЛог('Ошибка отправки отчета: ' + error.message, УРОВНИ_ЛОГА.ОШИБКА);
        }
    });
    
    // Кнопка переключения лога
    const toggleLogButton = document.getElementById('toggleLog');
    if (toggleLogButton) {
        toggleLogButton.addEventListener('click', toggleLog);
    }
});

async function сохранитьНастройки() {
    function парситьТекстовуюОбласть(idТекстовойОбласти) {
        var элемент = $(`#${idТекстовойОбласти}`)[0].value;
        var записи = элемент.split("\n")
            .filter(str => str.trim() != "");
        return записи;
    }
    
    var новыеДанные = {};
    НАСТРОЙКИ.textArea.forEach((val) => новыеДанные[val] = парситьТекстовуюОбласть(val));
    НАСТРОЙКИ.other.forEach((val) => {
        const элемент = $(`#${val}`)[0];
        if (элемент) {
            новыеДанные[val] = элемент.value;
        }
    });
    
    // Сохранить статистику
    новыеДанные.stats = статистика;
    
    await chrome.storage.sync.set(новыеДанные);
}

// Обработчик сообщений для обновлений от фонового скрипта
function обработчикСообщенийПопапа(request, sender, sendResponse) {
    if (request.type === 'stats-update') {
        статистика = { ...статистика, ...request.stats };
        обновитьСтатистику();
        добавитьЛог(`Статистика обновлена: ${request.stats.взятыхЗаявок || 0} взято`, УРОВНИ_ЛОГА.ИНФО);
    } else if (request.type === 'lead-taken') {
        статистика.взятыхЗаявок++;
        обновитьСтатистику();
        добавитьЛог(`Заявка взята: ${request.leadText}`, УРОВНИ_ЛОГА.УСПЕХ);
    } else if (request.type === 'lead-skipped') {
        статистика.пропущенныхЗаявок++;
        обновитьСтатистику();
        добавитьЛог(`Заявка пропущена: ${request.reason}`, УРОВНИ_ЛОГА.ПРЕДУПРЕЖДЕНИЕ);
    } else if (request.type === 'error') {
        добавитьЛог(`Ошибка: ${request.message}`, УРОВНИ_ЛОГА.ОШИБКА);
    } else if (request.type === 'log-entry') {
        // Обработать записи лога из фонового скрипта
        const уровень = request.level === 'УСПЕХ' ? УРОВНИ_ЛОГА.УСПЕХ :
                      request.level === 'ПРЕДУПРЕЖДЕНИЕ' ? УРОВНИ_ЛОГА.ПРЕДУПРЕЖДЕНИЕ :
                      request.level === 'ОШИБКА' ? УРОВНИ_ЛОГА.ОШИБКА : УРОВНИ_ЛОГА.ИНФО;
        добавитьЛог(request.message, уровень);
    }
}

chrome.runtime.onMessage.addListener(обработчикСообщенийПопапа);

// Инициализация
добавитьЛог('Расширение загружено', УРОВНИ_ЛОГА.ИНФО);
загрузитьНастройки();
настроитьСелекторыЗвука();
loadLogState();