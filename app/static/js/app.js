// static/js/app.js
class LibToolApp {
    constructor() {
        this.books = [];
        this.readers = [];
        this.issues = [];
        this.currentPage = 'books';
        this.genresChart = null;
        this.bookSortOrder = 'default'; // 'default', 'count_asc', 'count_desc'

        this.init();
    }

    init() {
        this.bindEvents();
        this.showPage('books');
        this.showNotification('Приложение загружено', 'success');
    }

    bindEvents() {
        console.log('🔧 Инициализация обработчиков событий...');

        // Навигация
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.showPage(e.target.dataset.page);
            });
        });

        // Кнопки действий
        document.getElementById('btn-new-book')?.addEventListener('click', () => this.openBookModal());
        document.getElementById('btn-new-reader')?.addEventListener('click', () => this.openReaderModal());
        document.getElementById('btn-new-issue')?.addEventListener('click', () => this.openIssueModal());
        document.getElementById('btn-refresh-stats')?.addEventListener('click', () => this.loadReports());
        document.getElementById('btn-export-excel')?.addEventListener('click', () => this.exportToExcel());

        // Кнопка скачивания правил - ПРАВИЛЬНЫЙ ID
        const rulesBtn = document.getElementById('downloadRules');
        console.log('🔍 Поиск кнопки downloadRules:', rulesBtn);

        if (rulesBtn) {
            rulesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('✅ Кнопка "Скачать правила" нажата');
                this.downloadRules();
            });
            console.log('✅ Обработчик кнопки правил установлен');
        } else {
            console.error('❌ Кнопка downloadRules не найдена!');
            // Создаем временную кнопку
            this.createTempRulesButton();
        }

        // Формы
        document.getElementById('book-form')?.addEventListener('submit', (e) => this.saveBook(e));
        document.getElementById('reader-form')?.addEventListener('submit', (e) => this.saveReader(e));
        document.getElementById('issue-form')?.addEventListener('submit', (e) => this.saveIssue(e));

        // Отмена в модальных окнах
        document.getElementById('book-cancel')?.addEventListener('click', () => this.closeBookModal());
        document.getElementById('reader-cancel')?.addEventListener('click', () => this.closeReaderModal());
        document.getElementById('issue-cancel')?.addEventListener('click', () => this.closeIssueModal());

        // Удаление
        document.getElementById('book-delete')?.addEventListener('click', () => this.deleteBookHandler());
        document.getElementById('reader-delete')?.addEventListener('click', () => this.deleteReaderHandler());

        // Фильтры
        document.getElementById('search')?.addEventListener('input', () => this.renderBooks());
        document.getElementById('filter-status')?.addEventListener('change', () => this.renderBooks());
        document.getElementById('search-readers')?.addEventListener('input', () => this.renderReaders());
        document.getElementById('filter-status-readers')?.addEventListener('change', () => this.renderReaders());
        document.getElementById('filter-status-issues')?.addEventListener('change', () => this.renderIssues());

        console.log('✅ Все обработчики инициализированы');
    }

    // Утилиты
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 4000);
    }

    showLoading(page, show) {
        const loading = document.getElementById(`${page}-loading`);
        const container = document.getElementById(`${page}-container`);

        if (loading) loading.style.display = show ? 'block' : 'none';
        if (container) container.style.display = show ? 'none' : 'block';
    }

    async apiCall(url, options = {}) {
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Call Failed:', error);
            throw error;
        }
    }

    // Навигация по страницам
// Навигация по страницам - ИСПРАВЛЕННАЯ ВЕРСИЯ
    showPage(page) {
        console.log(`🔄 Переход на страницу: ${page}`);

        // Скрываем все страницы
        document.querySelectorAll('.page').forEach(p => {
            if (p && p.classList) {
                p.classList.remove('active');
            }
        });

        // Скрываем все кнопки навигации
        document.querySelectorAll('.nav-btn').forEach(b => {
            if (b && b.classList) {
                b.classList.remove('active');
            }
        });

        // Скрываем все действия страниц (проверяем существование)
        document.querySelectorAll('.page-action').forEach(a => {
            if (a && a.classList) {
                a.classList.remove('active');
            }
        });

        // Скрываем все фильтры (проверяем существование)
        document.querySelectorAll('.filter-group').forEach(f => {
            if (f && f.classList) {
                f.classList.remove('active');
            }
        });

        // Показываем выбранную страницу (проверяем существование элементов)
        const pageElement = document.getElementById(`${page}-page`);
        const navButton = document.querySelector(`[data-page="${page}"]`);
        const pageActions = document.getElementById(`${page}-actions`);
        const pageFilters = document.getElementById(`${page}-filters`);

        if (pageElement && pageElement.classList) {
            pageElement.classList.add('active');
            console.log(`✅ Страница ${page} активирована`);
        } else {
            console.error(`❌ Элемент ${page}-page не найден`);
        }

        if (navButton && navButton.classList) {
            navButton.classList.add('active');
        }

        if (pageActions && pageActions.classList) {
            pageActions.classList.add('active');
        }

        if (pageFilters && pageFilters.classList) {
            pageFilters.classList.add('active');
        }

        // Обновляем заголовок
        const titles = {
            'books': '📖 Каталог книг',
            'readers': '👥 Управление читателями',
            'issues': '🔄 Выдача и возврат книг',
            'reports': '📊 Отчеты и статистика'
        };

        const pageTitle = document.getElementById('page-title');
        if (pageTitle) {
            pageTitle.textContent = titles[page] || 'Библиотека';
        }

        this.currentPage = page;
        this.loadPageData();
    }

    async loadPageData() {
        switch(this.currentPage) {
            case 'books':
                await this.loadBooks();
                break;
            case 'readers':
                await this.loadReaders();
                break;
            case 'issues':
                await this.loadIssues();
                break;
            case 'reports':
                await this.loadReports();
                break;
        }
    }

    // Книги
    async loadBooks() {
        try {
            this.showLoading('books', true);
            this.books = await this.apiCall('/api/books');
            this.renderBooks();
        } catch (error) {
            this.showNotification('Ошибка загрузки книг: ' + error.message, 'error');
        } finally {
            this.showLoading('books', false);
        }
    }

    renderBooks() {
        const container = document.getElementById('books-container');
        if (!container) return;

        const searchTerm = document.getElementById('search')?.value.toLowerCase() || '';
        const statusFilter = document.getElementById('filter-status')?.value || '';

        let filteredBooks = this.books.filter(book => {
            const matchesSearch = book.name.toLowerCase().includes(searchTerm) ||
                                book.author.toLowerCase().includes(searchTerm);
            const matchesStatus = !statusFilter || book.status === statusFilter;
            return matchesSearch && matchesStatus;
        });

        // Применяем сортировку
        filteredBooks = this.sortBooks(filteredBooks);

        this.renderBooksTableView(container, filteredBooks);
    }

    sortBooks(books) {
        switch(this.bookSortOrder) {
            case 'count_asc':
                return [...books].sort((a, b) => a.count - b.count);
            case 'count_desc':
                return [...books].sort((a, b) => b.count - a.count);
            default:
                return books;
        }
    }

    setBookSortOrder(order) {
        this.bookSortOrder = order;
        this.renderBooks();
    }

    renderBooksTableView(container, books) {
        let html = `
            <div class="table-container">
                <div class="table-header">
                    <div class="sort-controls">
                        <label>Сортировка по количеству:</label>
                        <select id="book-sort" onchange="app.setBookSortOrder(this.value)">
                            <option value="default" ${this.bookSortOrder === 'default' ? 'selected' : ''}>По умолчанию</option>
                            <option value="count_asc" ${this.bookSortOrder === 'count_asc' ? 'selected' : ''}>По возрастанию</option>
                            <option value="count_desc" ${this.bookSortOrder === 'count_desc' ? 'selected' : ''}>По убыванию</option>
                        </select>
                    </div>
                </div>
                <table class="table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Название</th>
                            <th>Автор</th>
                            <th>Жанр</th>
                            <th>Кол-во</th>
                            <th>Статус</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        books.forEach(book => {
            html += `
                <tr>
                    <td>${book.id}</td>
                    <td><strong>${this.escapeHtml(book.name)}</strong></td>
                    <td>${this.escapeHtml(book.author)}</td>
                    <td>${this.escapeHtml(book.genre || '-')}</td>
                    <td>${book.count}</td>
                    <td class="status-${book.status}">${this.getBookStatusText(book.status)}</td>
                    <td>
                        <div class="table-actions">
                            <button class="btn success small" onclick="app.downloadCertificate(${book.id})" title="Скачать сертификат">
                                📄 Сертификат
                            </button>
                            <button class="btn secondary small" onclick="app.editBook(${book.id})" title="Редактировать">
                                ✏️ Редактировать
                            </button>
                            <button class="btn danger small" onclick="app.deleteBook(${book.id})" title="Удалить">
                                🗑️ Удалить
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });

        html += `</tbody></table></div>`;
        container.innerHTML = books.length ? html : '<div class="text-center">Книги не найдены</div>';
    }

    getBookStatusText(status) {
        const statusMap = {
            'available': 'Доступно',
            'issued': 'Выдано'
        };
        return statusMap[status] || status;
    }

    async downloadCertificate(bookId) {
        try {
            this.showNotification('Генерация сертификата...', 'info');

            const response = await fetch(`/api/certificate/${bookId}`);
            if (!response.ok) {
                throw new Error('Ошибка генерации сертификата');
            }

            // Создаем blob и скачиваем файл
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;

            // Получаем имя файла из заголовков ответа
            const contentDisposition = response.headers.get('content-disposition');
            let filename = `certificate_book_${bookId}.docx`;
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                if (filenameMatch) {
                    filename = filenameMatch[1];
                }
            }

            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            this.showNotification('Сертификат успешно скачан', 'success');
        } catch (error) {
            console.error('Certificate download error:', error);
            this.showNotification('Ошибка скачивания сертификата: ' + error.message, 'error');
        }
    }

    // Скачивание правил библиотеки
    async downloadRules() {
        try {
            console.log('📥 Начало скачивания правил...');
            this.showNotification('Подготовка файла правил...', 'info');

            const response = await fetch('/api/rules/download');
            console.log('🔍 Ответ от сервера:', response.status, response.statusText);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Ошибка HTTP:', response.status, errorText);
                throw new Error(`Ошибка загрузки правил: ${response.status} ${response.statusText}`);
            }

            // Проверяем тип контента
            const contentType = response.headers.get('content-type');
            console.log('🔍 Content-Type:', contentType);

            // Создаем blob и скачиваем файл
            const blob = await response.blob();
            console.log('🔍 Размер blob:', blob.size, 'байт');

            if (blob.size === 0) {
                throw new Error('Получен пустой файл');
            }

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;

            // Получаем имя файла из заголовков ответа
            const contentDisposition = response.headers.get('content-disposition');
            console.log('🔍 Content-Disposition:', contentDisposition);

            let filename = 'Правила_библиотеки.pdf';
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                if (filenameMatch) {
                    filename = filenameMatch[1];
                }
            }

            a.download = filename;
            a.style.display = 'none';
            document.body.appendChild(a);
            console.log('🔍 Запуск скачивания файла:', filename);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            console.log('✅ Файл успешно скачан');
            this.showNotification('Правила библиотеки успешно скачаны', 'success');

        } catch (error) {
            console.error('❌ Ошибка скачивания правил:', error);
            this.showNotification('Ошибка скачивания правил: ' + error.message, 'error');
        }
    }

    openBookModal(book = null) {
        const modal = document.getElementById('modal-book');
        const title = document.getElementById('modal-book-title');
        const deleteBtn = document.getElementById('book-delete');

        if (book) {
            title.textContent = 'Редактировать книгу';
            document.getElementById('book-id').value = book.id;
            document.getElementById('book-name').value = book.name;
            document.getElementById('book-author').value = book.author;
            document.getElementById('book-genre').value = book.genre || '';
            document.getElementById('book-count').value = book.count;
            deleteBtn.classList.remove('hidden');
        } else {
            title.textContent = 'Добавить книгу';
            document.getElementById('book-form').reset();
            document.getElementById('book-id').value = '';
            deleteBtn.classList.add('hidden');
        }

        modal.classList.remove('hidden');
    }

    closeBookModal() {
        document.getElementById('modal-book').classList.add('hidden');
    }

    async editBook(bookId) {
        try {
            const book = await this.apiCall(`/api/books/${bookId}`);
            this.openBookModal(book);
        } catch (error) {
            this.showNotification('Ошибка загрузки книги: ' + error.message, 'error');
        }
    }

    async saveBook(event) {
        event.preventDefault();

        const formData = {
            name: document.getElementById('book-name').value.trim(),
            author: document.getElementById('book-author').value.trim(),
            genre: document.getElementById('book-genre').value.trim(),
            count: parseInt(document.getElementById('book-count').value)
        };

        if (!formData.name || !formData.author) {
            this.showNotification('Заполните название и автора книги', 'error');
            return;
        }

        try {
            const bookId = document.getElementById('book-id').value;
            const url = bookId ? `/api/books/${bookId}` : '/api/books';
            const method = bookId ? 'PUT' : 'POST';

            await this.apiCall(url, {
                method: method,
                body: JSON.stringify(formData)
            });

            this.closeBookModal();
            await this.loadBooks();
            this.showNotification(bookId ? 'Книга обновлена' : 'Книга добавлена', 'success');

        } catch (error) {
            this.showNotification('Ошибка сохранения: ' + error.message, 'error');
        }
    }

    async deleteBook(bookId) {
        if (!confirm('Вы уверены, что хотите удалить эту книгу?')) return;

        try {
            await this.apiCall(`/api/books/${bookId}`, { method: 'DELETE' });
            await this.loadBooks();
            this.showNotification('Книга удалена', 'success');
        } catch (error) {
            this.showNotification('Ошибка удаления: ' + error.message, 'error');
        }
    }

    deleteBookHandler() {
        const bookId = document.getElementById('book-id').value;
        if (bookId) {
            this.deleteBook(parseInt(bookId));
        }
    }

    // Читатели
    async loadReaders() {
        try {
            this.showLoading('readers', true);
            this.readers = await this.apiCall('/api/readers');
            this.renderReaders();
        } catch (error) {
            this.showNotification('Ошибка загрузки читателей: ' + error.message, 'error');
        } finally {
            this.showLoading('readers', false);
        }
    }

    renderReaders() {
        const container = document.getElementById('readers-container');
        if (!container) return;

        const searchTerm = document.getElementById('search-readers')?.value.toLowerCase() || '';
        const statusFilter = document.getElementById('filter-status-readers')?.value || '';

        const filteredReaders = this.readers.filter(reader => {
            const matchesSearch = reader.full_name.toLowerCase().includes(searchTerm);
            const matchesStatus = !statusFilter || reader.status === statusFilter;
            return matchesSearch && matchesStatus;
        });

        this.renderReadersTableView(container, filteredReaders);
    }

    renderReadersTableView(container, readers) {
        let html = `
            <div class="table-container">
                <table class="table">
                    <thead>
                        <tr>
                            <th>ФИО</th>
                            <th>Контакты</th>
                            <th>Адрес</th>
                            <th>Дата регистрации</th>
                            <th>Книг на руках</th>
                            <th>Статус</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        readers.forEach(reader => {
            html += `
                <tr>
                    <td><strong>${this.escapeHtml(reader.full_name)}</strong></td>
                    <td>
                        ${reader.phone ? `📞 ${this.escapeHtml(reader.phone)}<br>` : ''}
                        ${reader.email ? `📧 ${this.escapeHtml(reader.email)}` : ''}
                    </td>
                    <td>${this.escapeHtml(reader.address || '-')}</td>
                    <td>${new Date(reader.registration_date).toLocaleDateString('ru-RU')}</td>
                    <td>${reader.books_count}</td>
                    <td class="status-${reader.status}">${reader.status === 'active' ? 'Активен' : 'Неактивен'}</td>
                    <td>
                        <div class="table-actions">
                            <button class="btn secondary small" onclick="app.editReader(${reader.id})">
                                ✏️ Редактировать
                            </button>
                            <button class="btn danger small" onclick="app.deleteReader(${reader.id})">
                                🗑️ Удалить
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        container.innerHTML = readers.length ? html : '<div class="text-center">Читатели не найдены</div>';
    }

    openReaderModal(reader = null) {
        const modal = document.getElementById('modal-reader');
        const title = document.getElementById('modal-reader-title');
        const deleteBtn = document.getElementById('reader-delete');

        if (reader) {
            title.textContent = 'Редактировать читателя';
            document.getElementById('reader-id').value = reader.id;
            document.getElementById('reader-name').value = reader.full_name;
            document.getElementById('reader-phone').value = reader.phone || '';
            document.getElementById('reader-email').value = reader.email || '';
            document.getElementById('reader-address').value = reader.address || '';
            document.getElementById('reader-status').value = reader.status;
            deleteBtn.classList.remove('hidden');
        } else {
            title.textContent = 'Добавить читателя';
            document.getElementById('reader-form').reset();
            document.getElementById('reader-id').value = '';
            document.getElementById('reader-status').value = 'active';
            deleteBtn.classList.add('hidden');
        }

        modal.classList.remove('hidden');
    }

    closeReaderModal() {
        document.getElementById('modal-reader').classList.add('hidden');
    }

    async editReader(readerId) {
        const reader = this.readers.find(r => r.id === readerId);
        if (reader) {
            this.openReaderModal(reader);
        } else {
            this.showNotification('Читатель не найден', 'error');
        }
    }

    async saveReader(event) {
        event.preventDefault();

        const formData = {
            full_name: document.getElementById('reader-name').value.trim(),
            phone: document.getElementById('reader-phone').value.trim(),
            email: document.getElementById('reader-email').value.trim(),
            address: document.getElementById('reader-address').value.trim(),
            status: document.getElementById('reader-status').value
        };

        if (!formData.full_name) {
            this.showNotification('Введите ФИО читателя', 'error');
            return;
        }

        try {
            const readerId = document.getElementById('reader-id').value;
            const url = readerId ? `/api/readers/${readerId}` : '/api/readers';
            const method = readerId ? 'PUT' : 'POST';

            await this.apiCall(url, {
                method: method,
                body: JSON.stringify(formData)
            });

            this.closeReaderModal();
            await this.loadReaders();
            this.showNotification(readerId ? 'Читатель обновлен' : 'Читатель добавлен', 'success');

        } catch (error) {
            this.showNotification('Ошибка сохранения: ' + error.message, 'error');
        }
    }

    async deleteReader(readerId) {
        if (!confirm('Вы уверены, что хотите удалить этого читателя?')) return;

        try {
            await this.apiCall(`/api/readers/${readerId}`, { method: 'DELETE' });
            await this.loadReaders();
            this.showNotification('Читатель удален', 'success');
        } catch (error) {
            this.showNotification('Ошибка удаления: ' + error.message, 'error');
        }
    }

    deleteReaderHandler() {
        const readerId = document.getElementById('reader-id').value;
        if (readerId) {
            this.deleteReader(parseInt(readerId));
        }
    }

    // Выдачи книг
    async loadIssues() {
        try {
            this.showLoading('issues', true);
            this.issues = await this.apiCall('/api/issues');
            this.renderIssues();
        } catch (error) {
            this.showNotification('Ошибка загрузки выдач: ' + error.message, 'error');
        } finally {
            this.showLoading('issues', false);
        }
    }

    renderIssues() {
        const container = document.getElementById('issues-container');
        if (!container) return;

        const statusFilter = document.getElementById('filter-status-issues')?.value || '';
        const filteredIssues = this.issues.filter(issue =>
            !statusFilter || issue.status === statusFilter
        );

        this.renderIssuesTableView(container, filteredIssues);
    }

    renderIssuesTableView(container, issues) {
        let html = `
            <div class="table-container">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Книга</th>
                            <th>Читатель</th>
                            <th>Дата выдачи</th>
                            <th>Планируемый возврат</th>
                            <th>Фактический возврат</th>
                            <th>Статус</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        issues.forEach(issue => {
            const isOverdue = issue.status === 'overdue';
            const isIssued = issue.status === 'issued';
            const isReturned = issue.status === 'returned';

            // Определяем стиль для статуса
            let statusClass = 'status-' + issue.status;
            let statusText = this.getIssueStatusText(issue.status);

            // Добавляем иконку для просроченных
            if (isOverdue) {
                statusText = '⏰ ' + statusText;
            }

            html += `
                <tr>
                    <td><strong>${this.escapeHtml(issue.book_name)}</strong></td>
                    <td>${this.escapeHtml(issue.reader_name)}</td>
                    <td>${new Date(issue.issue_date).toLocaleDateString('ru-RU')}</td>
                    <td class="${isOverdue ? 'text-danger' : ''}">${new Date(issue.planned_return_date).toLocaleDateString('ru-RU')}</td>
                    <td>${issue.actual_return_date ? new Date(issue.actual_return_date).toLocaleDateString('ru-RU') : '-'}</td>
                    <td class="${statusClass}">${statusText}</td>
                    <td>
                        ${isIssued ? `
                            <div class="table-actions">
                                <button class="btn primary small" onclick="app.returnIssue(${issue.id})" title="Принять возврат">
                                    ✅ Вернуть
                                </button>
                                <button class="btn warning small" onclick="app.markOverdue(${issue.id})" title="Отметить как просроченную">
                                    ⏰ Просрочено
                                </button>
                            </div>
                        ` : ''}
                        ${isOverdue ? `
                            <div class="table-actions">
                                <button class="btn primary small" onclick="app.returnIssue(${issue.id})" title="Принять возврат">
                                    ✅ Вернуть
                                </button>
                            </div>
                        ` : ''}
                        ${isReturned ? '<span class="text-center">-</span>' : ''}
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        container.innerHTML = issues.length ? html : '<div class="text-center">Выдачи не найдены</div>';
    }

    // Экспорт в Excel - УЛУЧШЕННАЯ ВЕРСИЯ
    async exportToExcel() {
        try {
            console.log('📊 Запрос на экспорт в Excel...');
            this.showNotification('Подготовка Excel файла...', 'info');

            // Добавляем индикатор загрузки
            const exportBtn = document.getElementById('btn-export-excel');
            const originalText = exportBtn?.innerHTML;
            if (exportBtn) {
                exportBtn.innerHTML = '⏳ Подготовка...';
                exportBtn.disabled = true;
            }

            const response = await fetch('/api/issues/export-excel');
            console.log('🔍 Ответ от сервера:', response.status, response.statusText);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Ошибка HTTP:', response.status, errorText);
                throw new Error(`Ошибка создания Excel файла: ${response.status} ${response.statusText}`);
            }

            // Проверяем тип контента
            const contentType = response.headers.get('content-type');
            console.log('🔍 Content-Type:', contentType);

            if (!contentType || !contentType.includes('spreadsheet')) {
                console.warn('⚠️ Получен не Excel файл:', contentType);
            }

            // Создаем blob и скачиваем файл
            const blob = await response.blob();
            console.log('🔍 Размер blob:', blob.size, 'байт');

            if (blob.size === 0) {
                throw new Error('Получен пустой файл');
            }

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;

            // Получаем имя файла из заголовков ответа
            const contentDisposition = response.headers.get('content-disposition');
            console.log('🔍 Content-Disposition:', contentDisposition);

            let filename = 'выдачи_книг.xlsx';
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                if (filenameMatch) {
                    filename = filenameMatch[1];
                }
            }

            a.download = filename;
            a.style.display = 'none';
            document.body.appendChild(a);
            console.log('🔍 Запуск скачивания файла:', filename);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            console.log('✅ Файл успешно скачан');
            this.showNotification('Excel файл успешно скачан', 'success');

        } catch (error) {
            console.error('❌ Ошибка экспорта в Excel:', error);
            this.showNotification('Ошибка экспорта в Excel: ' + error.message, 'error');
        } finally {
            // Восстанавливаем кнопку
            const exportBtn = document.getElementById('btn-export-excel');
            if (exportBtn) {
                exportBtn.innerHTML = originalText || '📊 Экспорт в Excel';
                exportBtn.disabled = false;
            }
        }
    }

    async checkOverdueIssues() {
        try {
            this.showNotification('Проверка просроченных выдач...', 'info');

            // Добавляем индикатор загрузки
            const btn = document.getElementById('btn-check-overdue');
            const originalText = btn?.innerHTML;
            if (btn) {
                btn.innerHTML = '⏳ Проверка...';
                btn.disabled = true;
            }

            const result = await this.apiCall('/api/issues/check-overdue', {
                method: 'POST'
            });

            this.showNotification(result.message, 'success');
            await this.loadIssues(); // Обновляем список выдач

        } catch (error) {
            this.showNotification('Ошибка проверки просрочек: ' + error.message, 'error');
        } finally {
            // Восстанавливаем кнопку
            const btn = document.getElementById('btn-check-overdue');
            if (btn) {
                btn.innerHTML = originalText || '<span>⏰</span><span>Проверить просрочки</span>';
                btn.disabled = false;
            }
        }
    }

    getIssueStatusText(status) {
        const statusMap = {
            'issued': 'Выдана',
            'returned': 'Возвращена',
            'overdue': 'Просрочена'
        };
        return statusMap[status] || status;
    }

    async markOverdue(issueId) {
        if (!confirm('Отметить выдачу как просроченную? Читателю будет начислен штраф.')) return;

        try {
            await this.apiCall(`/api/issues/${issueId}/mark-overdue`, {
                method: 'POST'
            });

            await Promise.all([this.loadIssues(), this.loadReports()]);
            this.showNotification('Выдача отмечена как просроченная', 'warning');

        } catch (error) {
            this.showNotification('Ошибка отметки просрочки: ' + error.message, 'error');
        }
    }

    async returnIssue(issueId) {
        if (!confirm('Подтвердите прием возврата книги?')) return;

        try {
            await this.apiCall(`/api/issues/${issueId}/return`, { method: 'POST' });
            await Promise.all([this.loadIssues(), this.loadBooks(), this.loadReaders()]);
            this.showNotification('Возврат книги принят', 'success');
        } catch (error) {
            this.showNotification('Ошибка приема возврата: ' + error.message, 'error');
        }
    }

    openIssueModal() {
        this.populateIssueSelects();
        const modal = document.getElementById('modal-issue');

        // Установка дат по умолчанию
        const today = new Date().toISOString().split('T')[0];
        const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        document.getElementById('issue-date').value = today;
        document.getElementById('issue-return-date').value = twoWeeks;

        modal.classList.remove('hidden');
    }

    closeIssueModal() {
        document.getElementById('modal-issue').classList.add('hidden');
    }

    async populateIssueSelects() {
        if (this.books.length === 0) await this.loadBooks();
        if (this.readers.length === 0) await this.loadReaders();

        const bookSelect = document.getElementById('issue-book');
        const readerSelect = document.getElementById('issue-reader');

        // Заполняем книги (только доступные)
        bookSelect.innerHTML = '<option value="">Выберите книгу</option>';
        this.books
            .filter(book => book.count > 0 && book.status === 'available')
            .forEach(book => {
                const option = document.createElement('option');
                option.value = book.id;
                option.textContent = `${book.name} - ${book.author} (доступно: ${book.count})`;
                bookSelect.appendChild(option);
            });

        // Заполняем читателей (только активных)
        readerSelect.innerHTML = '<option value="">Выберите читателя</option>';
        this.readers
            .filter(reader => reader.status === 'active')
            .forEach(reader => {
                const option = document.createElement('option');
                option.value = reader.id;
                option.textContent = `${reader.full_name} (книг на руках: ${reader.books_count})`;
                readerSelect.appendChild(option);
            });
    }

    async saveIssue(event) {
        event.preventDefault();

        const formData = {
            book_id: parseInt(document.getElementById('issue-book').value),
            reader_id: parseInt(document.getElementById('issue-reader').value),
            planned_return_date: document.getElementById('issue-return-date').value
        };

        if (!formData.book_id || !formData.reader_id || !formData.planned_return_date) {
            this.showNotification('Заполните все поля', 'error');
            return;
        }

        try {
            await this.apiCall('/api/issues', {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            this.closeIssueModal();
            await Promise.all([this.loadBooks(), this.loadIssues(), this.loadReaders()]);
            this.showNotification('Выдача книги оформлена', 'success');

        } catch (error) {
            this.showNotification('Ошибка оформления выдачи: ' + error.message, 'error');
        }
    }

    // Отчеты
    async loadReports() {
        try {
            this.showLoading('reports', true);
            const stats = await this.apiCall('/api/reports/stats');
            this.renderReports(stats);
        } catch (error) {
            this.showNotification('Ошибка загрузки отчетов: ' + error.message, 'error');
        } finally {
            this.showLoading('reports', false);
        }
    }

    renderReports(stats) {
        const container = document.getElementById('reports-container');
        if (!container) return;

        let html = `
            <div class="reports-container">
                <div class="report-card">
                    <h3>📊 Общая статистика</h3>
                    <div class="stats-grid">
                        <div class="stat-item">
                            <span>Всего книг:</span>
                            <span class="stat-value">${stats.books.total}</span>
                        </div>
                        <div class="stat-item">
                            <span>Доступно книг:</span>
                            <span class="stat-value">${stats.books.available}</span>
                        </div>
                        <div class="stat-item">
                            <span>Всего читателей:</span>
                            <span class="stat-value">${stats.readers.total}</span>
                        </div>
                        <div class="stat-item">
                            <span>Активных читателей:</span>
                            <span class="stat-value">${stats.readers.active}</span>
                        </div>
                        <div class="stat-item">
                            <span>Всего выдач:</span>
                            <span class="stat-value">${stats.issues.total}</span>
                        </div>
                        <div class="stat-item">
                            <span>Текущих выдач:</span>
                            <span class="stat-value">${stats.issues.current}</span>
                        </div>
                    </div>
                </div>

                <div class="report-card">
                    <h3>📚 Распределение по жанрам</h3>
                    <div style="height: 300px; position: relative;">
                        <canvas id="genreChart"></canvas>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;
        this.renderGenreChart(stats.genres);
    }

    renderGenreChart(genres) {
        const ctx = document.getElementById('genreChart').getContext('2d');

        if (this.genresChart) {
            this.genresChart.destroy();
        }

        this.genresChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(genres),
                datasets: [{
                    data: Object.values(genres),
                    backgroundColor: [
                        '#3498db', '#e74c3c', '#2ecc71', '#9b59b6',
                        '#f1c40f', '#1abc9c', '#34495e', '#e67e22',
                        '#95a5a6', '#d35400'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                },
                layout: {
                    padding: {
                        left: 10,
                        right: 10,
                        top: 10,
                        bottom: 10
                    }
                }
            }
        });
    }
}

// Инициализация приложения
let app;

document.addEventListener('DOMContentLoaded', function() {
    app = new LibToolApp();
});