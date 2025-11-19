/**
 * ROI Calculator - Vanilla JavaScript
 * Compatible with Vue.js and WordPress
 */

(function() {
    'use strict';

    // State management
    const state = {
        painPoints: [
            { id: '1', title: 'We spend too much time looking for content.', hours: 0 },
            { id: '2', title: "I don't know if we have the latest version of an asset.", hours: 0 },
            { id: '3', title: "We're constantly reformatting files.", hours: 0 },
            { id: '4', title: 'Campaigns take forever to launch.', hours: 0 },
            { id: '5', title: 'We recreate content we already have.', hours: 0 },
            { id: '6', title: 'Struggle to stay on-brand across teams and channels.', hours: 0 }
        ],
        teamSize: 0,
        hourlyRate: 0,
        currency: 'USD',
        showResults: false
    };

    // Currency conversion rate (1 EUR = 1.08 USD)
    const EUR_TO_USD_RATE = 1.08;

    // Pain point short titles for breakdown
    const painPointShortTitles = [
        'Time Searching Content',
        'Version Control Confusion',
        'File Reformatting Overhead',
        'Campaign Launch Delays',
        'Recreating Existing Content',
        'Brand Consistency Issues'
    ];

    // Initialize the calculator
    function init() {
        setupEventListeners();
        updateWaveFill();
    }

    // Setup all event listeners
    function setupEventListeners() {
        // Pain point sliders
        const sliders = document.querySelectorAll('.roi-slider');
        sliders.forEach(slider => {
            slider.addEventListener('input', handleSliderChange);
            slider.addEventListener('mousedown', () => handleSliderInteraction(slider, true));
            slider.addEventListener('mouseup', () => handleSliderInteraction(slider, false));
            slider.addEventListener('touchstart', () => handleSliderInteraction(slider, true));
            slider.addEventListener('touchend', () => handleSliderInteraction(slider, false));
        });

        // Team size and hourly rate inputs
        const teamSizeInput = document.getElementById('team-size');
        const hourlyRateInput = document.getElementById('hourly-rate');
        const currencySelector = document.getElementById('currency-selector');

        teamSizeInput.addEventListener('input', handleTeamSizeChange);
        teamSizeInput.addEventListener('focus', (e) => e.target.select());

        hourlyRateInput.addEventListener('input', handleHourlyRateChange);
        hourlyRateInput.addEventListener('focus', (e) => e.target.select());

        currencySelector.addEventListener('change', handleCurrencyChange);

        // Tooltip buttons
        const tooltipButtons = document.querySelectorAll('.roi-info-button');
        tooltipButtons.forEach(button => {
            button.addEventListener('mouseenter', showTooltip);
            button.addEventListener('mouseleave', hideTooltip);
            button.addEventListener('focus', showTooltip);
            button.addEventListener('blur', hideTooltip);
        });
    }

    // Handle slider value change
    function handleSliderChange(e) {
        const slider = e.target;
        const id = slider.dataset.id;
        const value = parseFloat(slider.value);

        // Update state (storing daily hours)
        const painPoint = state.painPoints.find(pp => pp.id === id);
        if (painPoint) {
            painPoint.hours = value;
        }

        // Update UI
        updateSliderAppearance(slider, value);
        updateSliderTooltip(slider, value);
        updatePainPointCard(slider, value);
        updatePainPointSavings(id, value);
        showResultsIfReady();
        updateCalculations();
        updateWaveFill();
    }

    // Handle slider interaction (show/hide tooltip)
    function handleSliderInteraction(slider, isInteracting) {
        const container = slider.closest('.roi-slider-container');
        const tooltip = container.querySelector('.roi-slider-tooltip');
        const value = parseInt(slider.value);

        if (value > 0) {
            tooltip.style.display = isInteracting ? 'block' : 'block';
        }
    }

    // Update slider appearance
    function updateSliderAppearance(slider, value) {
        const percentage = (value / 8) * 100; // Convert 0-8 range to 0-100%
        slider.style.background = `linear-gradient(to right, #08A97E 0%, #08A97E ${percentage}%, rgba(250,145,0,0.2) ${percentage}%, rgba(250,145,0,0.2) 100%)`;
    }

    // Update slider tooltip
    function updateSliderTooltip(slider, value) {
        const container = slider.closest('.roi-slider-container');
        const tooltip = container.querySelector('.roi-slider-tooltip');
        const valueSpan = tooltip.querySelector('.roi-slider-value');

        if (value > 0) {
            tooltip.style.display = 'block';
            // Display value with 1 decimal if needed, otherwise whole number
            const displayValue = value % 1 === 0 ? value.toString() : value.toFixed(1);
            valueSpan.textContent = displayValue + (value === 8 ? '+' : '');
            // Position tooltip to align with slider thumb center (accounting for 24px thumb width)
            const percentage = (value / 8) * 100;
            const offset = 12 - (percentage * 24 / 100);
            tooltip.style.left = `calc(${percentage}% + ${offset}px)`;
        } else {
            tooltip.style.display = 'none';
        }
    }

    // Update pain point card styling
    function updatePainPointCard(slider, value) {
        const card = slider.closest('.roi-pain-point-card');
        if (value > 0) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    }

    // Update pain point savings display
    function updatePainPointSavings(id, hours) {
        const card = document.querySelector(`.roi-pain-point-card[data-id="${id}"]`);
        if (!card) return;

        const savingsDisplay = card.querySelector('.roi-pain-point-savings');
        if (!savingsDisplay) return;

        const savingsAmount = savingsDisplay.querySelector('.roi-pain-point-savings-amount');
        if (!savingsAmount) return;

        // Calculate and display savings if we have all required inputs
        if (hours > 0 && state.teamSize > 0 && state.hourlyRate > 0) {
            const WORKING_DAYS_PER_YEAR = 260;
            const annualSavings = hours * WORKING_DAYS_PER_YEAR * state.teamSize * state.hourlyRate;
            savingsAmount.textContent = formatCurrency(annualSavings);
        } else {
            // Reset to $0 if conditions not met
            savingsAmount.textContent = formatCurrency(0);
        }
    }

    // Update all pain point savings displays
    function updateAllPainPointSavings() {
        state.painPoints.forEach(pp => {
            updatePainPointSavings(pp.id, pp.hours);
        });
    }

    // Handle team size change
    function handleTeamSizeChange(e) {
        state.teamSize = Math.max(0, parseInt(e.target.value) || 0);

        // Update input styling
        if (state.teamSize > 0) {
            e.target.classList.add('active');
        } else {
            e.target.classList.remove('active');
        }

        updateAllPainPointSavings();
        showResultsIfReady();
        updateCalculations();
        updateWaveFill();
    }

    // Handle hourly rate change
    function handleHourlyRateChange(e) {
        state.hourlyRate = Math.max(0, parseInt(e.target.value) || 0);

        // Update input styling
        if (state.hourlyRate > 0) {
            e.target.classList.add('active');
        } else {
            e.target.classList.remove('active');
        }

        updateAllPainPointSavings();
        showResultsIfReady();
        updateCalculations();
        updateWaveFill();
    }

    // Handle currency change
    function handleCurrencyChange(e) {
        const oldCurrency = state.currency;
        const newCurrency = e.target.value;

        if (oldCurrency === newCurrency) return;

        state.currency = newCurrency;

        // Convert the hourly rate value
        const hourlyRateInput = document.getElementById('hourly-rate');
        const currentRate = parseFloat(hourlyRateInput.value) || 0;

        if (currentRate > 0) {
            let convertedRate;
            if (newCurrency === 'EUR' && oldCurrency === 'USD') {
                // USD to EUR
                convertedRate = Math.round(currentRate / EUR_TO_USD_RATE);
            } else if (newCurrency === 'USD' && oldCurrency === 'EUR') {
                // EUR to USD
                convertedRate = Math.round(currentRate * EUR_TO_USD_RATE);
            }
            hourlyRateInput.value = convertedRate;
            state.hourlyRate = convertedRate;
        }

        updateAllPainPointSavings();
        updateCalculations();
        updateCurrencySymbols();
    }

    // Calculate all values
    function calculate() {
        // Convert daily hours to annual hours (260 working days per year)
        const WORKING_DAYS_PER_YEAR = 260;

        // Sum of daily hours per employee, then convert to annual
        const totalDailyHours = state.painPoints.reduce((sum, pp) => sum + pp.hours, 0);
        const totalAnnualHours = totalDailyHours * WORKING_DAYS_PER_YEAR * state.teamSize;

        // Calculate total savings: Annual Hours × Hourly rate
        const totalSavings = totalAnnualHours * state.hourlyRate;

        // Calculate total annual team cost (assuming 2080 working hours per year per employee)
        const totalAnnualTeamCost = state.teamSize * state.hourlyRate * 2080;

        // Calculate ROI percentage
        const roi = totalAnnualTeamCost > 0 ? Math.round((totalSavings / totalAnnualTeamCost) * 100) : 0;

        const breakdown = state.painPoints.map((pp, index) => ({
            ...pp,
            shortTitle: painPointShortTitles[index],
            savings: pp.hours * WORKING_DAYS_PER_YEAR * state.teamSize * state.hourlyRate,
            percentage: totalAnnualHours > 0 ? ((pp.hours * WORKING_DAYS_PER_YEAR * state.teamSize) / totalAnnualHours) * 100 : 0
        }));

        return {
            totalHours: Math.round(totalAnnualHours),
            totalSavings,
            roi,
            breakdown
        };
    }

    // Update calculations and UI
    function updateCalculations() {
        const calculations = calculate();

        // Always update monthly savings (visible by default)
        const monthlySavings = Math.round(calculations.totalSavings / 12);
        document.getElementById('monthly-savings').textContent = formatCurrency(monthlySavings);

        if (!state.showResults) {
            return;
        }

        // Update summary card
        document.getElementById('total-savings').textContent = formatCurrency(calculations.totalSavings);
        document.getElementById('cta-savings').textContent = formatCurrency(calculations.totalSavings);
    }

    // Show results if inputs are ready
    function showResultsIfReady() {
        const hasPainPoints = state.painPoints.some(pp => pp.hours > 0);
        const isReady = state.teamSize > 0 && state.hourlyRate > 0 && hasPainPoints;

        if (isReady && !state.showResults) {
            state.showResults = true;

            const summaryCard = document.querySelector('.roi-summary-card');
            if (summaryCard) {
                summaryCard.classList.add('active');
            }
        }
    }

    // Calculate progress for wave fill
    function calculateProgress() {
        let completedInputs = 0;

        // Count pain points with values > 0
        state.painPoints.forEach(pp => {
            if (pp.hours > 0) completedInputs++;
        });

        // Count team size
        if (state.teamSize > 0) completedInputs++;

        // Count hourly rate
        if (state.hourlyRate > 0) completedInputs++;

        return completedInputs;
    }

    // Update wave fill based on progress
    function updateWaveFill() {
        const progress = calculateProgress();
        const summaryCard = document.querySelector('.roi-summary-card');

        // Remove all progress attributes
        for (let i = 1; i <= 8; i++) {
            summaryCard.removeAttribute(`data-progress`);
        }

        // Set current progress
        if (progress > 0) {
            summaryCard.setAttribute('data-progress', progress);
        }
    }

    // Show tooltip
    function showTooltip(e) {
        const button = e.currentTarget;
        const tooltipId = button.dataset.tooltip;
        const tooltip = document.getElementById('tooltip-' + tooltipId);
        if (tooltip) {
            tooltip.style.display = 'block';
        }
    }

    // Hide tooltip
    function hideTooltip(e) {
        const button = e.currentTarget;
        const tooltipId = button.dataset.tooltip;
        const tooltip = document.getElementById('tooltip-' + tooltipId);
        if (tooltip) {
            tooltip.style.display = 'none';
        }
    }

    // Get currency symbol
    function getCurrencySymbol() {
        return state.currency === 'EUR' ? '€' : '$';
    }

    // Format currency value
    function formatCurrency(value) {
        const formattedValue = value.toLocaleString();
        if (state.currency === 'EUR') {
            return formattedValue + ' €';
        } else {
            return '$' + formattedValue;
        }
    }

    // Update all currency symbols in the UI
    function updateCurrencySymbols() {
        // Update summary card
        const totalSavingsEl = document.getElementById('total-savings');
        if (totalSavingsEl) {
            const value = parseFloat(totalSavingsEl.textContent.replace(/[$€,\s]/g, ''));
            if (!isNaN(value)) {
                totalSavingsEl.textContent = formatCurrency(value);
            }
        }

        // Update CTA savings
        const ctaSavingsEl = document.getElementById('cta-savings');
        if (ctaSavingsEl) {
            const value = parseFloat(ctaSavingsEl.textContent.replace(/[$€,\s]/g, ''));
            if (!isNaN(value)) {
                ctaSavingsEl.textContent = formatCurrency(value);
            }
        }

        // Update monthly savings
        const monthlySavingsEl = document.getElementById('monthly-savings');
        if (monthlySavingsEl) {
            const value = parseFloat(monthlySavingsEl.textContent.replace(/[$€,\s]/g, ''));
            if (!isNaN(value)) {
                monthlySavingsEl.textContent = formatCurrency(value);
            }
        }

        // Update pain point savings amounts
        const painPointAmounts = document.querySelectorAll('.roi-pain-point-savings-amount');
        painPointAmounts.forEach(el => {
            const value = parseFloat(el.textContent.replace(/[$€,\s]/g, ''));
            if (!isNaN(value)) {
                el.textContent = formatCurrency(value);
            }
        });
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Export for Vue.js compatibility
    if (typeof window !== 'undefined') {
        window.ROICalculator = {
            init,
            state,
            calculate,
            updateCalculations
        };
    }

})();
