document.addEventListener('DOMContentLoaded', () => {

    //=== DOM Element References
    const markdownInput = document.getElementById('markdown-input');
    const markdownPreview = document.getElementById('markdown-preview');
    const workspace = document.getElementById('workspace');
    const viewButtons = document.querySelectorAll('.view-btn');
    const toolButtons = document.querySelectorAll('.tool-btn');

    const themeToggleBtn = document.getElementById('theme-toggle');
    const copyBtn = document.getElementById('copy-btn');
    const downloadBtn = document.getElementById('download-btn');
    const clearBtn = document.getElementById('clear-btn');

    const saveStatus = document.getElementById('save-status');
    const wordCountEl = document.getElementById('word-count');
    const charCountEl = document.getElementById('char-count');
    const readTimeEl = document.getElementById('read-time');

    const confirmModal = document.getElementById('confirm-modal');
    const cancelClearBtn = document.getElementById('cancel-clear');
    const confirmClearBtn = document.getElementById('confirm-clear');

    const toastEl = document.getElementById('toast');
    const toastMessageEl = document.getElementById('toast-message');


    //=== Local Storage Keys & Default Sample Content
    const STORAGE_CONTENT_KEY = 'markdown_studio_content_v1';
    const STORAGE_THEME_KEY = 'markdown_studio_theme_v1';

    const DEFAULT_MARKDOWN = `# Welcome to Markdown Studio ✨

Write clean **Markdown** on the left and watch it render *instantly* on the right.

## 🚀 Key Features
- **Live Real-Time Preview** powered by Marked.js & DOMPurify
- **Formatting Toolbar** with keyboard shortcuts (\`Ctrl+B\`, \`Ctrl+I\`)
- **Auto-Save** via Browser Local Storage
- **One-Click Export** to \`.md\` files or clipboard

> "Simplicity is about subtracting the obvious and adding the meaningful." — John Maeda

### 💻 Code Example
\`\`\`javascript
function greet(name) {
    return \`Hello, \${name}! Ready to write some Markdown?\`;
}
console.log(greet('Developer'));
\`\`\`

### 📊 Supported Elements Table

| Element | Markdown Syntax | Status |
| :--- | :--- | :--- |
| **Bold** | \`**text**\` | Supported |
| *Italic* | \`*text*\` | Supported |
| [Hyperlink](https://example.com) | \`[Title](URL)\` | Supported |
| Inline Code | \`\\\`code\\\`\` | Supported |

---

1. Click any toolbar button above to insert syntax.
2. Switch between **Editor**, **Split**, and **Preview** views in the header.
3. Toggle **Dark Mode** anytime using the moon/sun icon.
`;

    //=== Configure Marked.js
    if (typeof marked !== 'undefined') {
        marked.setOptions({
            breaks: true,
            gfm: true
        });
    }

    //=== Core Rendering & Statistics Logic
    function renderMarkdown() {
        const rawText = markdownInput.value;

        // Parse Markdown and sanitize HTML to prevent XSS
        if (typeof marked !== 'undefined' && typeof DOMPurify !== 'undefined') {
            const parsedHTML = marked.parse(rawText);
            markdownPreview.innerHTML = DOMPurify.sanitize(parsedHTML);
        } else {
            markdownPreview.textContent = rawText;
        }

        updateDocumentStats(rawText);
        saveContentLocally(rawText);
    }
    function updateDocumentStats(text) {
        const trimmed = text.trim();
        const words = trimmed ? trimmed.split(/\s+/).length : 0;
        const chars = text.length;
        const minutes = Math.ceil(words / 200);

        wordCountEl.innerHTML = `<i class="fa-solid fa-align-left"></i> ${words} ${words === 1 ? 'word' : 'words'}`;
        charCountEl.innerHTML = `<i class="fa-solid fa-keyboard"></i> ${chars} ${chars === 1 ? 'character' : 'characters'}`;
        readTimeEl.innerHTML = `<i class="fa-regular fa-clock"></i> ${minutes} min read`;
    }
    let saveTimeout;
    function saveContentLocally(text) {
        saveStatus.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Saving...`;
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => {
            localStorage.setItem(STORAGE_CONTENT_KEY, text);
            saveStatus.innerHTML = `<i class="fa-solid fa-check"></i> Saved locally`;
        }, 300);
    }

    //=== Toolbar Markdown Insertion Helper
    function applyMarkdownSyntax(action) {
        const start = markdownInput.selectionStart;
        const end = markdownInput.selectionEnd;
        const selectedText = markdownInput.value.substring(start, end);
        let replacement = '';
        let cursorOffsetStart = 0;
        let cursorOffsetEnd = 0;

        switch (action) {
            case 'h1':
                replacement = `# ${selectedText || 'Heading 1'}`;
                cursorOffsetStart = 2;
                cursorOffsetEnd = replacement.length;
                break;
            case 'h2':
                replacement = `## ${selectedText || 'Heading 2'}`;
                cursorOffsetStart = 3;
                cursorOffsetEnd = replacement.length;
                break;
            case 'h3':
                replacement = `### ${selectedText || 'Heading 3'}`;
                cursorOffsetStart = 4;
                cursorOffsetEnd = replacement.length;
                break;
            case 'bold':
                replacement = `**${selectedText || 'bold text'}**`;
                cursorOffsetStart = 2;
                cursorOffsetEnd = replacement.length - 2;
                break;
            case 'italic':
                replacement = `*${selectedText || 'italic text'}*`;
                cursorOffsetStart = 1;
                cursorOffsetEnd = replacement.length - 1;
                break;
            case 'strikethrough':
                replacement = `~~${selectedText || 'strikethrough'}~~`;
                cursorOffsetStart = 2;
                cursorOffsetEnd = replacement.length - 2;
                break;
            case 'ul':
                replacement = selectedText
                    ? selectedText.split('\n').map(line => `- ${line}`).join('\n')
                    : `- List item 1\n- List item 2`;
                cursorOffsetStart = 2;
                cursorOffsetEnd = replacement.length;
                break;
            case 'ol':
                replacement = selectedText
                    ? selectedText.split('\n').map((line, i) => `${i + 1}. ${line}`).join('\n')
                    : `1. First item\n2. Second item`;
                cursorOffsetStart = 3;
                cursorOffsetEnd = replacement.length;
                break;
            case 'quote':
                replacement = selectedText
                    ? selectedText.split('\n').map(line => `> ${line}`).join('\n')
                    : `> Blockquote text`;
                cursorOffsetStart = 2;
                cursorOffsetEnd = replacement.length;
                break;
            case 'code':
                replacement = `\`${selectedText || 'inline code'}\``;
                cursorOffsetStart = 1;
                cursorOffsetEnd = replacement.length - 1;
                break;
            case 'codeblock':
                replacement = `\n\`\`\`javascript\n${selectedText || '// Your code here'}\n\`\`\`\n`;
                cursorOffsetStart = 15;
                cursorOffsetEnd = replacement.length - 5;
                break;
            case 'link':
                replacement = `[${selectedText || 'Link text'}](https://example.com)`;
                cursorOffsetStart = 1;
                cursorOffsetEnd = (selectedText || 'Link text').length + 1;
                break;
            case 'image':
                replacement = `![${selectedText || 'Alt text'}](https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600)`;
                cursorOffsetStart = 2;
                cursorOffsetEnd = (selectedText || 'Alt text').length + 2;
                break;
            case 'table':
                replacement = `\n| Column 1 | Column 2 | Column 3 |\n| :--- | :---: | ---: |\n| Cell 1 | Cell 2 | Cell 3 |\n| Cell 4 | Cell 5 | Cell 6 |\n`;
                cursorOffsetStart = 3;
                cursorOffsetEnd = 11;
                break;
            case 'hr':
                replacement = `\n---\n`;
                cursorOffsetStart = replacement.length;
                cursorOffsetEnd = replacement.length;
                break;
            default:
                return;
        }
        markdownInput.setRangeText(replacement, start, end, 'select');
        markdownInput.focus();
        markdownInput.setSelectionRange(start + cursorOffsetStart, start + cursorOffsetEnd);
        renderMarkdown();
    }

    //=== Toast Notification Helper
    let toastTimer;
    function showToast(message) {
        toastMessageEl.textContent = message;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove('show');
        }, 2600);
    }

    
    //=== Event Listeners
    // Real-time input listener
    markdownInput.addEventListener('input', renderMarkdown);

    // Keyboard shortcuts & Tab indentation
    markdownInput.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = markdownInput.selectionStart;
            const end = markdownInput.selectionEnd;
            markdownInput.setRangeText('    ', start, end, 'end');
            renderMarkdown();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            applyMarkdownSyntax('bold');
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
            e.preventDefault();
            applyMarkdownSyntax('italic');
        }
    });

    // Formatting toolbar buttons
    toolButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const action = btn.getAttribute('data-action');
            applyMarkdownSyntax(action);
        });
    });

    // View mode switching (Editor / Split / Preview)
    viewButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            viewButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const mode = btn.getAttribute('data-view');
            workspace.classList.remove('view-editor', 'view-split', 'view-preview');
            workspace.classList.add(`view-${mode}`);
        });
    });

    // Theme toggle (Dark / Light)
    function applyTheme(theme) {
        const icon = themeToggleBtn.querySelector('i');
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            icon.className = 'fa-solid fa-sun';
        } else {
            document.body.classList.remove('dark-theme');
            icon.className = 'fa-solid fa-moon';
        }
        localStorage.setItem(STORAGE_THEME_KEY, theme);
    }

    themeToggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.contains('dark-theme');
        applyTheme(isDark ? 'light' : 'dark');
    });

    // Copy Markdown to Clipboard
    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(markdownInput.value);
            showToast('Markdown copied to clipboard!');
        } catch (err) {
            markdownInput.select();
            document.execCommand('copy');
            showToast('Markdown copied to clipboard!');
        }
    });

    // Download / Export as .md file using Blob & URL API
    downloadBtn.addEventListener('click', () => {
        const content = markdownInput.value;
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `document-${new Date().toISOString().slice(0, 10)}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Exported Markdown file (.md)');
    });

    // Clear Editor Content with Confirmation Modal
    clearBtn.addEventListener('click', () => {
        if (!markdownInput.value.trim()) {
            showToast('Editor is already empty.');
            return;
        }
        confirmModal.classList.remove('hidden');
    });

    cancelClearBtn.addEventListener('click', () => {
        confirmModal.classList.add('hidden');
    });

    confirmClearBtn.addEventListener('click', () => {
        markdownInput.value = '';
        renderMarkdown();
        confirmModal.classList.add('hidden');
        markdownInput.focus();
        showToast('Editor content cleared.');
    });

    // Close modal on outside click or Escape key
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) {
            confirmModal.classList.add('hidden');
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !confirmModal.classList.contains('hidden')) {
            confirmModal.classList.add('hidden');
        }
    });

    //=== Initialize App State from Local Storage
    const savedTheme = localStorage.getItem(STORAGE_THEME_KEY) || 'light';
    applyTheme(savedTheme);

    const savedContent = localStorage.getItem(STORAGE_CONTENT_KEY);
    markdownInput.value = savedContent !== null ? savedContent : DEFAULT_MARKDOWN;
    renderMarkdown();
});