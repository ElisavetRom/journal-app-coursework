describe('Логика поиска по каталогу', () => {
    const journals = [
        { title: "Мир фантастики", category: "Фантастика" },
        { title: "Наука и жизнь", category: "Наука" },
        { title: "Forbes", category: "Бизнес" }
    ];


    function searchJournals(term: string) {
        const lowerTerm = term.toLowerCase();
        return journals.filter(j => 
            j.title.toLowerCase().includes(lowerTerm) || 
            j.category.toLowerCase().includes(lowerTerm)
        );
    }

    test('Поиск по названию должен находить журнал', () => {
        const result = searchJournals("фантастика");
        expect(result.length).toBe(1);
        expect(result[0].title).toBe("Мир фантастики");
    });

    test('Поиск по категории должен работать', () => {
        const result = searchJournals("наука");
        expect(result.length).toBe(1);
        expect(result[0].title).toBe("Наука и жизнь");
    });

    test('Поиск без совпадений должен возвращать пустой массив', () => {
        const result = searchJournals("спорт");
        expect(result.length).toBe(0);
    });
});


describe('Преобразование формата даты', () => {
    function formatDateToISO(dateStr: string): string {
        const [day, month, year] = dateStr.split('.');
        return `${year}-${month}-${day}`;
    }

    test('Дата 31.12.2026 должна преобразоваться в 2026-12-31', () => {
        expect(formatDateToISO('31.12.2026')).toBe('2026-12-31');
    });

    test('Дата 01.01.2027 должна преобразоваться в 2027-01-01', () => {
        expect(formatDateToISO('01.01.2027')).toBe('2027-01-01');
    });
});


describe('Проверка прав доступа к API', () => {
    function checkAuth(context: { userId: string | null }) {
        if (!context.userId) {
            throw new Error("Не авторизован");
        }
        return true;
    }

    test('Если userId есть, доступ разрешен', () => {
        expect(checkAuth({ userId: "12345" })).toBe(true);
    });

    test('Если userId нет (null), должна быть ошибка', () => {
        expect(() => checkAuth({ userId: null })).toThrow("Не авторизован");
    });
});