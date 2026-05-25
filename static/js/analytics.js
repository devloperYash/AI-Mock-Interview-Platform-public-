// Analytics Dashboard JavaScript

// ─── NULL-SAFE UTILITIES ─────────────────────────────────────────────────────
/**
 * Convert null / undefined / NaN / "" to a safe number (default 0).
 */
function safeNumber(v, fallback = 0) {
    const n = parseFloat(v);
    return (v === null || v === undefined || v === '' || isNaN(n)) ? fallback : n;
}

/**
 * Safe average: returns '--' if array is empty, otherwise the numeric average.
 */
function safeAvg(arr) {
    const nums = (arr || []).map(v => safeNumber(v)).filter(n => !isNaN(n));
    if (nums.length === 0) return '--';
    return nums.reduce((a, b) => a + b, 0) / nums.length;
}

/**
 * Format a numeric value for display; returns '--' for unavailable averages.
 */
function fmtPct(v) {
    if (v === '--' || v === null || v === undefined) return '--';
    return safeNumber(v).toFixed(1);
}
// ─────────────────────────────────────────────────────────────────────────────

class AnalyticsDashboard {
    constructor() {
        this.charts = {};
        this.data = null;
        this.currentSection = 'overview';
        this.init();
        this.setupEventListeners();
    }

    async init() {
        await this.loadData();
        if (this.data && safeNumber(this.data.total_interviews) > 0) {
            this.updateMetrics();
            this.createCharts();
            this.showContent();
        } else {
            this.showNoDataMessage();
        }
    }

    setupEventListeners() {
        // Sidebar navigation
        document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.target.closest('.nav-link').getAttribute('data-section');
                this.switchSection(section);
            });
        });

        // Refresh button
        document.getElementById('refresh-btn')?.addEventListener('click', () => {
            this.refresh();
        });

        // Search functionality
        document.getElementById('history-search')?.addEventListener('input', (e) => {
            this.filterHistoryTable(e.target.value);
        });

        // Export table button
        document.getElementById('export-table')?.addEventListener('click', () => {
            this.exportTableData();
        });

        // Generate analytics report
        document.getElementById('generate-analytics-report')?.addEventListener('click', () => {
            this.generateAnalyticsReport();
        });

        // Chart zoom controls
        document.getElementById('chart-zoom-in')?.addEventListener('click', () => {
            this.zoomChart('in');
        });

        document.getElementById('chart-zoom-out')?.addEventListener('click', () => {
            this.zoomChart('out');
        });
    }

    switchSection(sectionName) {
        // Update sidebar active state
        document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show selected section
        document.getElementById(sectionName).classList.add('active');
        this.currentSection = sectionName;

        // Trigger chart resize if needed
        if (sectionName === 'performance' || sectionName === 'domains') {
            setTimeout(() => {
                this.resizeCharts();
            }, 100);
        }
    }

    async loadData() {
        try {
            const response = await fetch('/api/analytics-data');
            const raw = await response.json();
            // Warn if key fields are missing
            if (raw.total_interviews == null) {
                console.warn('[Analytics] total_interviews is null/undefined – defaulting to 0');
            }
            if (raw.avg_score == null) {
                console.warn('[Analytics] avg_score is null/undefined – defaulting to 0');
            }
            this.data = raw;
        } catch (error) {
            console.error('Error loading analytics data:', error);
            this.data = null;
        }
    }

    updateMetrics() {
        const d = this.data;

        const totalEl = document.getElementById('total-interviews');
        if (totalEl) totalEl.textContent = safeNumber(d.total_interviews);

        const avgScoreEl = document.getElementById('avg-score');
        if (avgScoreEl) {
            const avg = safeNumber(d.avg_score);
            avgScoreEl.textContent = avg > 0 ? avg.toFixed(1) + '%' : '--';
        }

        const bestDomainEl = document.getElementById('best-domain');
        if (bestDomainEl) bestDomainEl.textContent = d.best_domain || 'N/A';

        const improvEl = document.getElementById('improvement-rate');
        if (improvEl) {
            const rate = safeNumber(d.improvement_rate);
            improvEl.textContent = rate !== 0 ? fmtPct(rate) + '%' : '--';
        }

        const recentEl = document.getElementById('recent-activity');
        if (recentEl) recentEl.textContent = safeNumber(d.recent_activity);

        // Update activity progress bar
        const goal = 10;
        const recentActivity = safeNumber(d.recent_activity);
        const progress = Math.min((recentActivity / goal) * 100, 100);
        const progressEl = document.getElementById('activity-progress');
        if (progressEl) progressEl.style.width = progress + '%';
    }

    createCharts() {
        this.createPerformanceChart();
        this.createDomainChart();
        this.createDifficultyChart();
        this.updateHistoryTable();
    }

    createPerformanceChart() {
        const ctx = document.getElementById('performanceChart')?.getContext('2d');
        if (!ctx) return;

        const perfData = (this.data.performance_over_time || []);
        const labels = perfData.map(item => item.date || '');
        const scores = perfData.map(item => safeNumber(item.score));

        this.charts.performance = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Interview Score (%)',
                    data: scores,
                    borderColor: 'rgb(102, 126, 234)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: 'rgb(102, 126, 234)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: 'rgb(102, 126, 234)',
                        borderWidth: 1,
                        callbacks: {
                            afterLabel: function(context) {
                                const item = perfData[context.dataIndex];
                                if (!item) return '';
                                return `Role: ${item.role || 'N/A'}\nCompany: ${item.company || 'N/A'}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: {
                            color: '#94a3b8',
                            callback: value => value + '%'
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8' }
                    }
                },
                interaction: { intersect: false, mode: 'index' }
            }
        });
    }

    createDomainChart() {
        const ctx = document.getElementById('domainChart')?.getContext('2d');
        if (!ctx) return;

        const domainData = (this.data.domain_performance || []);
        if (domainData.length === 0) return; // No domain data – skip chart

        const colors = [
            '#d946ef', '#8b5cf6', '#06b6d4', '#22c55e',
            '#eab308', '#f43f5e', '#FF6384', '#C9CBCF'
        ];

        this.charts.domain = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: domainData.map(item => item.domain || 'Unknown'),
                datasets: [{
                    data: domainData.map(item => safeNumber(item.avg_score)),
                    backgroundColor: colors.slice(0, domainData.length),
                    borderWidth: 2,
                    borderColor: 'rgba(255,255,255,0.1)',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#94a3b8',
                            padding: 20,
                            usePointStyle: true,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = safeNumber(context.parsed).toFixed(1);
                                const count = safeNumber((domainData[context.dataIndex] || {}).count);
                                return `${label}: ${value}% (${count} interview${count !== 1 ? 's' : ''})`;
                            }
                        }
                    }
                }
            }
        });
    }

    createDifficultyChart() {
        const ctx = document.getElementById('difficultyChart')?.getContext('2d');
        if (!ctx) return;

        const diffData = (this.data.difficulty_distribution || []);
        if (diffData.length === 0) return;

        const colors = {
            'Easy': '#28a745',
            'Medium': '#ffc107',
            'Hard': '#dc3545'
        };

        this.charts.difficulty = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: diffData.map(item => item.difficulty || 'Unknown'),
                datasets: [{
                    label: 'Number of Interviews',
                    data: diffData.map(item => safeNumber(item.count)),
                    backgroundColor: diffData.map(item => colors[item.difficulty] || '#6c757d'),
                    borderColor: diffData.map(item => colors[item.difficulty] || '#6c757d'),
                    borderWidth: 1,
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#94a3b8', stepSize: 1 }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8' }
                    }
                }
            }
        });
    }

    updateHistoryTable() {
        const tbody = document.getElementById('history-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        const perfData = (this.data.performance_over_time || []);
        const sortedData = [...perfData].reverse();

        if (sortedData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#94a3b8; padding:30px;">No interview history yet.</td></tr>';
            return;
        }

        sortedData.forEach(item => {
            const score = safeNumber(item.score);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.date || 'N/A'}</td>
                <td><strong>${item.role || 'N/A'}</strong></td>
                <td>${item.company || 'N/A'}</td>
                <td><span class="badge bg-secondary">${item.domain || 'N/A'}</span></td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="progress me-2" style="width: 60px; height: 6px;">
                            <div class="progress-bar ${this.getScoreColor(score)}" style="width: ${score}%"></div>
                        </div>
                        <span class="fw-bold">${score > 0 ? score + '%' : '--'}</span>
                    </div>
                </td>
                <td>
                    <div class="btn-group" role="group">
                        <a href="/report/${safeNumber(item.id, '')}" class="btn btn-sm btn-outline-info">
                            <i class="fas fa-eye me-1"></i>View
                        </a>
                        <a href="/download-report/${safeNumber(item.id, '')}" class="btn btn-sm btn-outline-success">
                            <i class="fas fa-download me-1"></i>Download
                        </a>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    filterHistoryTable(searchTerm) {
        const tbody = document.getElementById('history-tbody');
        if (!tbody) return;
        const rows = tbody.querySelectorAll('tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
        });
    }

    exportTableData() {
        const perfData = (this.data.performance_over_time || []);
        if (perfData.length === 0) {
            alert('No data to export.');
            return;
        }
        const headers = ['Date', 'Role', 'Company', 'Domain', 'Score'];
        const csvContent = [
            headers.join(','),
            ...perfData.map(item =>
                [
                    item.date || '',
                    item.role || '',
                    item.company || '',
                    item.domain || 'N/A',
                    safeNumber(item.score)
                ].join(',')
            )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `interview_history_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    }

    generateAnalyticsReport() {
        alert('Analytics report generation feature coming soon!');
    }

    zoomChart(direction) {
        if (this.charts.performance) {
            const chart = this.charts.performance;
            const currentZoom = chart.options.scales.x.min || 0;
            const zoomStep = 2;
            if (direction === 'in') {
                chart.options.scales.x.min = Math.max(0, currentZoom - zoomStep);
            } else {
                chart.options.scales.x.min = Math.max(0, currentZoom + zoomStep);
            }
            chart.update();
        }
    }

    resizeCharts() {
        Object.values(this.charts).forEach(chart => {
            if (chart && chart.resize) chart.resize();
        });
    }

    getScoreColor(score) {
        const s = safeNumber(score);
        if (s >= 80) return 'bg-success';
        if (s >= 60) return 'bg-warning';
        if (s > 0)   return 'bg-danger';
        return 'bg-secondary'; // fallback for 0 / null
    }

    showContent() {
        const spinner = document.getElementById('loading-spinner');
        const content = document.getElementById('analytics-content');
        if (spinner) spinner.style.display = 'none';
        if (content) content.style.display = 'block';
    }

    showNoDataMessage() {
        const spinner = document.getElementById('loading-spinner');
        const noData = document.getElementById('no-data-message');
        if (spinner) spinner.style.display = 'none';
        if (noData) noData.style.display = 'flex';
    }

    async refresh() {
        const refreshBtn = document.getElementById('refresh-btn');
        if (!refreshBtn) return;
        const originalText = refreshBtn.innerHTML;

        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Refreshing...';
        refreshBtn.disabled = true;

        try {
            await this.loadData();
            if (this.data && safeNumber(this.data.total_interviews) > 0) {
                this.updateMetrics();
                this.updateHistoryTable();
            }
        } catch (error) {
            console.error('Error refreshing data:', error);
        } finally {
            refreshBtn.innerHTML = originalText;
            refreshBtn.disabled = false;
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    new AnalyticsDashboard();
});

// Export for potential use in other scripts
window.AnalyticsDashboard = AnalyticsDashboard;