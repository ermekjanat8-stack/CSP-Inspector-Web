# Один пробел и два разных хеша

1. В [конструкторе](https://csp-inspector-ermek-20261204.web.app/#/) найдите «Хеш встроенного скрипта».
2. Введите ровно `window.mark('matching')` без перевода строки. Нажмите «Рассчитать SHA-256».
3. Сравните результат с эталоном ниже.
4. Добавьте один пробел после закрывающей скобки. Рассчитайте хеш ещё раз.

Эталон из [тестовой страницы](../public/proof.html)

```text
'sha256-7ON1F7myHY7GgXOVLSfnbBBewDVM07JlncA/MdwwY/k='
```

Для независимой проверки запустите в терминале Node.js

```powershell
node -e "const h=require('node:crypto'),s='window.mark('+String.fromCharCode(39)+'matching'+String.fromCharCode(39)+')'; for(const t of [s,s+' ']) console.log(h.createHash('sha256').update(t).digest('base64'))"
```

В [лаборатории](https://csp-inspector-ermek-20261204.web.app/#/lab) нажмите «Запустить тест». Сравните первые две записи. Страница использует заранее заданный хеш и два фиксированных фрагмента. Введённый в конструкторе код остаётся текстом.
