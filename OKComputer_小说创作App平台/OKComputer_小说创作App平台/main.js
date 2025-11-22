// StoryCraft - 小说创作平台主要逻辑

class StoryCraftApp {
    constructor() {
        this.currentChapter = 0;
        this.chapters = [{
            id: Date.now(),
            title: '第一章',
            content: '',
            wordCount: 0,
            createdAt: new Date()
        }];
        this.dailyGoal = 1000;
        this.todayWords = 0;
        this.writingData = this.loadWritingData();
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadFromStorage();
        this.updateChapterList();
        this.updateStats();
        this.initChart();
        this.startAutoSave();
        this.initAnimations();
    }

    setupEventListeners() {
        // 编辑器事件
        const editor = document.getElementById('editor');
        editor.addEventListener('input', () => {
            this.updateContent();
            this.updatePreview();
            this.updateWordCount();
        });

        // 章节管理
        document.getElementById('addChapterBtn').addEventListener('click', () => this.addChapter());
        
        // 工具栏事件
        document.getElementById('saveBtn').addEventListener('click', () => this.save());
        document.getElementById('exportBtn').addEventListener('click', () => this.showExportModal());
        document.getElementById('formatBtn').addEventListener('click', () => this.formatText());
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());

        // 样式按钮
        document.getElementById('boldBtn').addEventListener('click', () => this.execCommand('bold'));
        document.getElementById('italicBtn').addEventListener('click', () => this.execCommand('italic'));

        // 字体设置
        document.getElementById('fontSize').addEventListener('change', (e) => {
            editor.style.fontSize = e.target.value + 'px';
        });

        document.getElementById('lineHeight').addEventListener('change', (e) => {
            editor.style.lineHeight = e.target.value;
        });

        // 快捷工具
        document.getElementById('synonymBtn').addEventListener('click', () => this.showSynonyms());
        document.getElementById('grammarBtn').addEventListener('click', () => this.checkGrammar());
        document.getElementById('focusModeBtn').addEventListener('click', () => this.toggleFocusMode());

        // 设置目标
        document.getElementById('setGoalBtn').addEventListener('click', () => this.showGoalModal());
        document.getElementById('confirmGoalBtn').addEventListener('click', () => this.setDailyGoal());
        document.getElementById('cancelGoalBtn').addEventListener('click', () => this.hideGoalModal());

        // 导出对话框
        document.getElementById('confirmExportBtn').addEventListener('click', () => this.exportDocument());
        document.getElementById('cancelExportBtn').addEventListener('click', () => this.hideExportModal());

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 's':
                        e.preventDefault();
                        this.save();
                        break;
                    case 'e':
                        e.preventDefault();
                        this.showExportModal();
                        break;
                    case 'f':
                        e.preventDefault();
                        this.formatText();
                        break;
                }
            }
        });

        // 点击编辑器外部关闭模态框
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                this.hideAllModals();
            }
        });
    }

    addChapter() {
        const newChapter = {
            id: Date.now(),
            title: `第${this.chapters.length + 1}章`,
            content: '',
            wordCount: 0,
            createdAt: new Date()
        };
        
        this.chapters.push(newChapter);
        this.currentChapter = this.chapters.length - 1;
        this.updateChapterList();
        this.loadChapterContent();
        this.updateStats();
        this.saveToStorage();
    }

    updateChapterList() {
        const chapterList = document.getElementById('chapterList');
        chapterList.innerHTML = '';

        this.chapters.forEach((chapter, index) => {
            const chapterElement = document.createElement('div');
            chapterElement.className = `chapter-item p-3 rounded-lg cursor-pointer border border-transparent hover:border-amber-300 ${index === this.currentChapter ? 'bg-amber-50 border-amber-300' : 'hover:bg-gray-50'}`;
            
            chapterElement.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <div class="font-medium text-gray-800 text-sm">${chapter.title}</div>
                        <div class="text-xs text-gray-500 mt-1">${chapter.wordCount} 字</div>
                    </div>
                    <button class="delete-chapter p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" data-index="${index}">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
            `;

            chapterElement.addEventListener('click', (e) => {
                if (!e.target.closest('.delete-chapter')) {
                    this.switchChapter(index);
                }
            });

            // 删除章节事件
            chapterElement.querySelector('.delete-chapter').addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteChapter(index);
            });

            chapterList.appendChild(chapterElement);
        });

        document.getElementById('chapterCount').textContent = this.chapters.length;
    }

    switchChapter(index) {
        if (index === this.currentChapter) return;
        
        this.saveCurrentChapter();
        this.currentChapter = index;
        this.loadChapterContent();
        this.updateChapterList();
        this.updateStats();
    }

    deleteChapter(index) {
        if (this.chapters.length <= 1) {
            alert('至少需要保留一个章节');
            return;
        }

        if (confirm('确定要删除这个章节吗？此操作不可撤销。')) {
            this.chapters.splice(index, 1);
            
            if (this.currentChapter >= this.chapters.length) {
                this.currentChapter = this.chapters.length - 1;
            }
            
            this.updateChapterList();
            this.loadChapterContent();
            this.updateStats();
            this.saveToStorage();
        }
    }

    loadChapterContent() {
        const editor = document.getElementById('editor');
        const chapter = this.chapters[this.currentChapter];
        
        editor.innerHTML = chapter.content || '';
        this.updatePreview();
        this.updateWordCount();
    }

    updateContent() {
        const editor = document.getElementById('editor');
        const content = editor.innerHTML;
        
        this.chapters[this.currentChapter].content = content;
        this.chapters[this.currentChapter].wordCount = this.countWords(content);
        
        this.updateStats();
        this.saveToStorage();
    }

    updatePreview() {
        const editor = document.getElementById('editor');
        const preview = document.getElementById('preview');
        const content = editor.textContent || editor.innerText;
        
        if (content.trim()) {
            const previewText = content.length > 200 ? content.substring(0, 200) + '...' : content;
            preview.innerHTML = `<p class="text-gray-700">${this.escapeHtml(previewText)}</p>`;
        } else {
            preview.innerHTML = '<p class="text-gray-500 italic">开始写作后将显示预览...</p>';
        }
    }

    updateWordCount() {
        const editor = document.getElementById('editor');
        const wordCount = this.countWords(editor.innerHTML);
        
        document.getElementById('currentWordCount').textContent = wordCount;
        
        // 更新章节字数
        this.chapters[this.currentChapter].wordCount = wordCount;
        this.updateChapterList();
    }

    updateStats() {
        const totalWords = this.chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0);
        const readingTime = Math.ceil(totalWords / 300); // 假设每分钟阅读300字
        
        document.getElementById('totalWords').textContent = totalWords;
        document.getElementById('todayWords').textContent = this.todayWords;
        document.getElementById('readingTime').textContent = readingTime;
        
        // 更新每日进度
        const progress = Math.min((this.todayWords / this.dailyGoal) * 100, 100);
        document.getElementById('dailyProgress').textContent = `${this.todayWords}/${this.dailyGoal}`;
        document.getElementById('dailyProgressBar').style.width = progress + '%';
    }

    countWords(html) {
        const text = html.replace(/<[^>]*>/g, '');
        return text.trim() ? text.trim().length : 0;
    }

    formatText() {
        const editor = document.getElementById('editor');
        let content = editor.innerHTML;
        
        // 清除多余的空行和空格
        content = content.replace(/<div><br><\/div>/g, '</p><p>');
        content = content.replace(/<div>/g, '<p>');
        content = content.replace(/<\/div>/g, '</p>');
        content = content.replace(/<p><\/p>/g, '');
        content = content.replace(/<p>\s*<\/p>/g, '');
        
        // 确保每个段落都有正确的间距
        const paragraphs = content.split('</p>');
        const formattedParagraphs = paragraphs.map(p => {
            if (p.trim() && p !== '<p>') {
                return p + '</p>';
            }
            return '';
        }).filter(p => p.trim());
        
        content = formattedParagraphs.join('');
        
        // 如果没有段落，将整个内容包装在段落中
        if (!content.includes('<p>')) {
            content = `<p>${content}</p>`;
        }
        
        editor.innerHTML = content;
        this.updateContent();
        
        // 显示格式化成功提示
        this.showNotification('文本已自动排版', 'success');
    }

    execCommand(command) {
        document.execCommand(command, false, null);
        this.updateContent();
    }

    toggleFullscreen() {
        const editor = document.getElementById('editor');
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            editor.requestFullscreen();
        }
    }

    showSynonyms() {
        const selection = window.getSelection();
        if (selection.toString().trim()) {
            const word = selection.toString().trim();
            // 这里可以实现同义词推荐功能
            this.showNotification(`正在查找"${word}"的同义词...`, 'info');
        } else {
            this.showNotification('请先选择要查找同义词的词语', 'warning');
        }
    }

    checkGrammar() {
        // 这里可以实现语法检查功能
        this.showNotification('语法检查功能开发中...', 'info');
    }

    toggleFocusMode() {
        document.body.classList.toggle('focus-mode');
        const sidebar = document.querySelector('.w-80');
        if (sidebar) {
            sidebar.style.display = sidebar.style.display === 'none' ? 'block' : 'none';
        }
    }

    showGoalModal() {
        document.getElementById('goalModal').classList.remove('hidden');
        document.getElementById('goalModal').classList.add('flex');
    }

    hideGoalModal() {
        document.getElementById('goalModal').classList.add('hidden');
        document.getElementById('goalModal').classList.remove('flex');
    }

    setDailyGoal() {
        const goal = parseInt(document.getElementById('goalInput').value);
        if (goal > 0) {
            this.dailyGoal = goal;
            this.updateStats();
            this.saveToStorage();
            this.hideGoalModal();
            this.showNotification(`每日目标已设置为 ${goal} 字`, 'success');
        }
    }

    showExportModal() {
        document.getElementById('exportModal').classList.remove('hidden');
        document.getElementById('exportModal').classList.add('flex');
    }

    hideExportModal() {
        document.getElementById('exportModal').classList.add('hidden');
        document.getElementById('exportModal').classList.remove('flex');
    }

    exportDocument() {
        const format = document.querySelector('input[name="exportFormat"]:checked').value;
        const content = this.chapters.map(chapter => 
            `# ${chapter.title}\n\n${chapter.content.replace(/<[^>]*>/g, '\n\n')}`
        ).join('\n\n');
        
        let filename = '我的小说';
        const bookTitle = document.getElementById('bookTitle').textContent;
        if (bookTitle !== '未命名小说') {
            filename = bookTitle;
        }
        
        switch(format) {
            case 'pdf':
                this.exportToPDF(content, filename);
                break;
            case 'word':
                this.exportToWord(content, filename);
                break;
            case 'txt':
                this.exportToText(content, filename);
                break;
            case 'markdown':
                this.exportToMarkdown(content, filename);
                break;
        }
        
        this.hideExportModal();
    }

    exportToText(content, filename) {
        const blob = new Blob([content.replace(/<[^>]*>/g, '')], { type: 'text/plain;charset=utf-8' });
        this.downloadFile(blob, `${filename}.txt`);
    }

    exportToMarkdown(content, filename) {
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        this.downloadFile(blob, `${filename}.md`);
    }

    exportToWord(content, filename) {
        const htmlContent = `
            <html>
            <head>
                <meta charset="utf-8">
                <title>${filename}</title>
                <style>
                    body { font-family: 'Times New Roman', serif; line-height: 1.6; margin: 40px; }
                    h1 { font-size: 24px; margin-bottom: 20px; }
                    p { margin-bottom: 12px; text-indent: 2em; }
                </style>
            </head>
            <body>
                ${content.replace(/\n/g, '</p><p>').replace(/# (.*?)<\/p>/g, '<h1>$1</h1>')}
            </body>
            </html>
        `;
        
        const blob = new Blob([htmlContent], { type: 'application/msword' });
        this.downloadFile(blob, `${filename}.doc`);
    }

    exportToPDF(content, filename) {
        // 简单的PDF导出实现
        this.showNotification('PDF导出功能开发中，请先使用其他格式', 'info');
    }

    downloadFile(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification(`文件已导出：${filename}`, 'success');
    }

    save() {
        this.saveToStorage();
        this.showNotification('作品已保存', 'success');
    }

    saveCurrentChapter() {
        const editor = document.getElementById('editor');
        this.chapters[this.currentChapter].content = editor.innerHTML;
        this.chapters[this.currentChapter].wordCount = this.countWords(editor.innerHTML);
    }

    startAutoSave() {
        setInterval(() => {
            this.saveCurrentChapter();
            this.saveToStorage();
        }, 30000); // 每30秒自动保存
    }

    saveToStorage() {
        const data = {
            chapters: this.chapters,
            currentChapter: this.currentChapter,
            dailyGoal: this.dailyGoal,
            todayWords: this.todayWords,
            lastSaved: new Date().toISOString()
        };
        
        localStorage.setItem('storycraft-data', JSON.stringify(data));
    }

    loadFromStorage() {
        const saved = localStorage.getItem('storycraft-data');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.chapters = data.chapters || this.chapters;
                this.currentChapter = data.currentChapter || 0;
                this.dailyGoal = data.dailyGoal || 1000;
                this.todayWords = data.todayWords || 0;
            } catch (e) {
                console.error('加载数据失败:', e);
            }
        }
    }

    loadWritingData() {
        // 生成模拟的写作趋势数据
        const data = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            data.push({
                date: date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
                words: Math.floor(Math.random() * 1500) + 500
            });
        }
        
        return data;
    }

    initChart() {
        const chartDom = document.getElementById('writingChart');
        const myChart = echarts.init(chartDom);
        
        const option = {
            grid: {
                left: '10%',
                right: '10%',
                top: '10%',
                bottom: '20%'
            },
            xAxis: {
                type: 'category',
                data: this.writingData.map(d => d.date),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    fontSize: 10,
                    color: '#6B7280'
                }
            },
            yAxis: {
                type: 'value',
                show: false
            },
            series: [{
                data: this.writingData.map(d => d.words),
                type: 'line',
                smooth: true,
                lineStyle: {
                    color: '#ED8936',
                    width: 2
                },
                itemStyle: {
                    color: '#ED8936'
                },
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: 'rgba(237, 137, 54, 0.3)' },
                            { offset: 1, color: 'rgba(237, 137, 54, 0.05)' }
                        ]
                    }
                }
            }]
        };
        
        myChart.setOption(option);
    }

    initAnimations() {
        // 页面加载动画
        anime({
            targets: '.chapter-item',
            translateX: [-20, 0],
            opacity: [0, 1],
            delay: anime.stagger(100),
            duration: 600,
            easing: 'easeOutQuart'
        });

        // 统计卡片动画
        anime({
            targets: '.stats-card',
            scale: [0.8, 1],
            opacity: [0, 1],
            delay: 300,
            duration: 800,
            easing: 'easeOutElastic(1, .8)'
        });
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `fixed top-20 right-4 px-4 py-2 rounded-lg text-white z-50 transform translate-x-full transition-transform duration-300`;
        
        switch(type) {
            case 'success':
                notification.classList.add('bg-green-500');
                break;
            case 'warning':
                notification.classList.add('bg-yellow-500');
                break;
            case 'error':
                notification.classList.add('bg-red-500');
                break;
            default:
                notification.classList.add('bg-blue-500');
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.classList.remove('translate-x-full');
        }, 100);
        
        // 隐藏动画
        setTimeout(() => {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    hideAllModals() {
        this.hideGoalModal();
        this.hideExportModal();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.storyCraftApp = new StoryCraftApp();
    
    // 设置编辑器占位符
    const editor = document.getElementById('editor');
    editor.addEventListener('focus', function() {
        if (this.textContent.trim() === '') {
            this.innerHTML = '';
        }
    });
    
    editor.addEventListener('blur', function() {
        if (this.textContent.trim() === '') {
            this.innerHTML = '<p><br></p>';
        }
    });
    
    // 初始化占位符
    if (editor.textContent.trim() === '') {
        editor.innerHTML = '<p><br></p>';
    }
});