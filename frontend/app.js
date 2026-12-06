const API_URL = 'http://localhost:30000/';
let currentToken = localStorage.getItem('token') || null;
let currentUsername = localStorage.getItem('username') || null;
let currentMode = 'login';

let allJournals = [];
let pendingJournalId = null;

window.onload = () => {
    if (currentToken) showMainScreen();
    else switchTab('login');
};

function switchTab(mode) {
    currentMode = mode;
    document.getElementById('auth-error').textContent = '';
    document.getElementById('tab-login').classList.toggle('active', mode === 'login');
    document.getElementById('tab-register').classList.toggle('active', mode === 'register');
    document.getElementById('auth-title').textContent = mode === 'login' ? 'Вход в систему' : 'Создание аккаунта';
    document.getElementById('submit-btn').textContent = mode === 'login' ? 'Войти' : 'Зарегистрироваться';
}

async function handleAuth() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorElement = document.getElementById('auth-error');

    if (!username || !password) {
        errorElement.textContent = "Заполните все поля";
        return;
    }

    const operation = currentMode === 'login' ? 'login' : 'register';
    const query = `mutation { ${operation}(username: "${username}", password: "${password}") { token username } }`;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        const result = await response.json();

        if (result.errors) {
            errorElement.textContent = result.errors[0].message;
            return;
        }

        currentToken = result.data[operation].token;
        currentUsername = result.data[operation].username;
        localStorage.setItem('token', currentToken);
        localStorage.setItem('username', currentUsername);
        showMainScreen();
    } catch (error) {
        errorElement.textContent = "Ошибка соединения";
    }
}

function showMainScreen() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('main-screen').classList.remove('hidden');
    document.getElementById('welcome-text').textContent = `Привет, ${currentUsername}`;
    switchView('catalog');
}

function switchView(view) {
    document.getElementById('nav-catalog').classList.toggle('active', view === 'catalog');
    document.getElementById('nav-subs').classList.toggle('active', view === 'subs');
    document.getElementById('view-catalog').classList.toggle('hidden', view !== 'catalog');
    document.getElementById('view-subs').classList.toggle('hidden', view !== 'subs');
    
    if (view === 'catalog') {
        loadJournals();
    } else {
        loadSubscriptions();
    }
}

function showAlert(title, message) {
    document.getElementById('alert-title').textContent = title;
    document.getElementById('alert-message').textContent = message;
    document.getElementById('modal-alert').classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}


document.getElementById('date-input')?.addEventListener('input', function (e) {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 8) value = value.slice(0, 8);
    let formatted = '';
    if (value.length > 0) formatted += value.slice(0, 2);
    if (value.length > 2) formatted += '.' + value.slice(2, 4);
    if (value.length > 4) formatted += '.' + value.slice(4, 8);
    e.target.value = formatted;
});

async function loadJournals() {
    const query = `query { journals { _id title price category description } }`;
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        const result = await response.json();
        allJournals = result.data.journals;
        renderJournals();
    } catch (error) {
        console.error("Ошибка загрузки журналов", error);
    }
}

function renderJournals() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const container = document.getElementById('journals-list');
    container.innerHTML = '';

    const filtered = allJournals.filter(j => 
        j.title.toLowerCase().includes(searchTerm) || 
        j.category.toLowerCase().includes(searchTerm)
    );

    if (filtered.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:#888;">Ничего не найдено</p>';
        return;
    }

    filtered.forEach(journal => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div>
                <h3>${journal.title}</h3>
                <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">${journal.category}</p>
                <p style="margin-top: 10px; font-size: 13px; color: #555; line-height: 1.4;">${journal.description || 'Описание отсутствует'}</p>
                <p class="price">${journal.price} ₽ / мес</p>
            </div>
            <button onclick="openSubscribeModal('${journal._id}', '${journal.title}', '${journal.price}', '${journal.description || ''}')">Подписаться</button>
        `;
        container.appendChild(card);
    });
}

function openSubscribeModal(journalId, title, price, description) {
    pendingJournalId = journalId;
    
    document.getElementById('subscribe-info').classList.remove('hidden');
    document.getElementById('renew-info').classList.add('hidden');
    
    document.getElementById('modal-title').textContent = "Оформление подписки";
    document.getElementById('modal-journal-name').textContent = title;
    document.getElementById('modal-journal-desc').textContent = description;
    document.getElementById('modal-journal-price').textContent = price + " ₽";
    document.getElementById('newsletter-checkbox').checked = false; 
    
    const btn = document.getElementById('modal-submit-btn');
    btn.textContent = 'Подписаться';
    btn.onclick = confirmSubscribe;

    document.getElementById('modal-subscribe').classList.remove('hidden');
}

async function confirmSubscribe() {
    const isSubscribedToNewsletter = document.getElementById('newsletter-checkbox').checked;
    
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    const isoDate = date.toISOString().split('T')[0];

    const query = `mutation { createSubscription(journalId: "${pendingJournalId}", endDate: "${isoDate}") { _id } }`;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ query })
        });
        const result = await response.json();

        if (result.errors) {
            showAlert("Ошибка", result.errors[0].message);
        } else {
            closeModal('modal-subscribe');
            
            let successMessage = `Вы успешно подписались на 1 месяц!`;
            if (isSubscribedToNewsletter) {
                successMessage += " Вы также подписаны на рассылку от этого издания.";
            }
            
            showAlert("Успех", successMessage);
            switchView('subs');
        }
    } catch (error) {
        showAlert("Ошибка", "Ошибка сервера");
    }
}

async function loadSubscriptions() {
    const query = `query { mySubscriptions { _id endDate journal { title price } } }`;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ query })
        });
        const result = await response.json();
        const subs = result.data.mySubscriptions;
        const container = document.getElementById('subscriptions-list');
        container.innerHTML = '';

        if (subs.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#888;">У вас пока нет активных подписок.</p>';
            return;
        }

        subs.forEach(sub => {
            const item = document.createElement('div');
            item.className = 'sub-item';
            
            const dateObj = new Date(sub.endDate);
            const formattedDate = `${String(dateObj.getDate()).padStart(2, '0')}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${dateObj.getFullYear()}`;
            
            item.innerHTML = `
                <div class="sub-info">
                    <h3>${sub.journal ? sub.journal.title : 'Журнал удален'}</h3>
                    <p>Действует до: <b>${formattedDate}</b></p>
                </div>
                <div class="sub-actions">
                    <button class="btn-renew" onclick="openRenewModal('${sub._id}', '${formattedDate}')">Продлить</button>
                    <button class="btn-cancel" onclick="cancelSubscription('${sub._id}')">Отписаться</button>
                </div>
            `;
            container.appendChild(item);
        });
    } catch (error) {
        console.error("Ошибка загрузки подписок", error);
    }
}

function openRenewModal(subId, currentDate) {
    pendingJournalId = subId;
    
    document.getElementById('subscribe-info').classList.add('hidden');
    document.getElementById('renew-info').classList.remove('hidden');
    
    document.getElementById('modal-title').textContent = "Продление подписки";
    document.getElementById('date-input').value = currentDate;
    
    const btn = document.getElementById('modal-submit-btn');
    btn.textContent = 'Продлить';
    btn.onclick = confirmRenew;

    document.getElementById('modal-subscribe').classList.remove('hidden');
}

async function confirmRenew() {
    const dateInput = document.getElementById('date-input').value;
    if (dateInput.length !== 10) {
        showAlert("Ошибка", "Введите дату полностью (ДД.ММ.ГГГГ)");
        return;
    }

    const [day, month, year] = dateInput.split('.');
    const isoDate = `${year}-${month}-${day}`;

    const query = `mutation { renewSubscription(subscriptionId: "${pendingJournalId}", newEndDate: "${isoDate}") }`;

    try {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ query })
        });
        closeModal('modal-subscribe');
        showAlert("Успех", "Подписка продлена!");
        loadSubscriptions();
    } catch (error) {
        showAlert("Ошибка", "Ошибка при продлении");
    }
}

function cancelSubscription(subId) {
    if (!confirm("Вы уверены, что хотите отписаться от этого журнала?")) return;

    const query = `mutation { cancelSubscription(subscriptionId: "${subId}") }`;

    fetch(API_URL, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({ query })
    }).then(() => {
        loadSubscriptions();
    }).catch(() => {
        showAlert("Ошибка", "Не удалось отписаться");
    });
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    currentToken = null;
    currentUsername = null;
    document.getElementById('main-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    switchTab('login');
}