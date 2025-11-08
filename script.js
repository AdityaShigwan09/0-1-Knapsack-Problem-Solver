document.addEventListener('DOMContentLoaded', function() {
    // Get all HTML elements
    const solveBtn = document.getElementById('solve-btn');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const resetBtn = document.getElementById('reset-btn');
    const stepInfo = document.getElementById('step-info');
    const stepVisualization = document.getElementById('step-visualization');
    const dpTableContainer = document.getElementById('dp-table-container');
    const weightsInput = document.getElementById('weights');
    const valuesInput = document.getElementById('values');
    const capacityInput = document.getElementById('capacity');
    const maxValueElement = document.getElementById('max-value');
    const selectedItemsElement = document.getElementById('selected-items');
    const totalWeightElement = document.getElementById('total-weight');

    // Variables to store data
    let currentStep = 0;
    let steps = [];
    let solution = null;
    let weights = [];
    let values = [];
    let capacity = 0;
    let sets = [];

    // Add event listeners to buttons
    solveBtn.addEventListener('click', solveKnapsack);
    prevBtn.addEventListener('click', showPreviousStep);
    nextBtn.addEventListener('click', showNextStep);
    resetBtn.addEventListener('click', resetVisualization);

    // Main function to solve the problem
    function solveKnapsack() {
        // Get input values
        weights = weightsInput.value.split(',').map(w => parseInt(w.trim()));
        values = valuesInput.value.split(',').map(v => parseInt(v.trim()));
        capacity = parseInt(capacityInput.value);

        // Check if inputs are valid
        if (weights.length !== values.length) {
            alert('Number of weights and values must be equal');
            return;
        }

        if (weights.some(isNaN) || values.some(isNaN) || isNaN(capacity)) {
            alert('Please enter valid numbers');
            return;
        }

        // Solve the problem
        solution = solveWithMergePurge();
        generateSteps();
        
        // Show results
        maxValueElement.textContent = solution.maxValue;
        selectedItemsElement.textContent = solution.selectedItems.join(', ');
        totalWeightElement.textContent = solution.totalWeight;

        // Enable navigation buttons
        currentStep = 0;
        updateStepDisplay();
    }

    // Merge and Purge algorithm
    function solveWithMergePurge() {
        const n = weights.length;
        sets = [];
        
        // Start with empty set S⁰
        let currentSet = [{value: 0, weight: 0, items: []}];
        sets.push([...currentSet]);
        
        // Process each item
        for (let i = 0; i < n; i++) {
            // MERGE: Create new solutions by adding current item
            let newSolutions = [];
            for (let sol of currentSet) {
                if (sol.weight + weights[i] <= capacity) {
                    newSolutions.push({
                        value: sol.value + values[i],
                        weight: sol.weight + weights[i],
                        items: [...sol.items, i + 1]
                    });
                }
            }
            
            // MERGE: Combine sets
            let mergedSet = [...currentSet, ...newSolutions];
            
            // PURGE: Remove bad solutions
            currentSet = purgeDominated(mergedSet);
            sets.push([...currentSet]);
        }
        
        // Find best solution
        let best = currentSet[0];
        for (let sol of currentSet) {
            if (sol.value > best.value) {
                best = sol;
            }
        }
        
        return {
            maxValue: best.value,
            selectedItems: best.items,
            totalWeight: best.weight,
            sets: sets
        };
    }

    // Remove dominated solutions
    function purgeDominated(solutions) {
        // Sort by weight
        solutions.sort((a, b) => a.weight - b.weight);
        
        let goodSolutions = [];
        let bestValue = -1;
        
        for (let sol of solutions) {
            // Keep only solutions with better value
            if (sol.value > bestValue) {
                goodSolutions.push(sol);
                bestValue = sol.value;
            }
        }
        
        return goodSolutions;
    }

    // Create step-by-step explanation
    function generateSteps() {
        steps = [];
        const n = weights.length;
        
        // Step 1: Start
        steps.push({
            title: "Step 1: Start with empty set",
            content: `
                <div class="set">S<sup>0</sup>= {(0,0)}</div>
                <p>We begin with an empty knapsack.</p>
            `,
            setIndex: 0
        });

        // Steps for each item
        for (let i = 0; i < n; i++) {
            const prevSet = sets[i];
            const currentSet = sets[i + 1];
            
            // MERGE step
            steps.push({
                title: `Step ${i + 2}: Add Item ${i + 1}`,
                content: `
                    <div class="calculation">Item ${i + 1}: Value=${values[i]}, Weight=${weights[i]}</div>
                    <div class="set">Current set: {${formatSet(prevSet)}}</div>
                    <p><strong>MERGE:</strong> Added new solutions with item ${i + 1}</p>
                `,
                setIndex: i + 1,
                stage: 'merge'
            });
            
            // PURGE step
            steps.push({
                title: `Step ${i + 2}: Remove Bad Solutions`,
                content: `
                    <div class="decision">PURGE: Removed dominated solutions</div>
                    <div class="set">New set: {${formatSet(currentSet)}}</div>
                    <p>Kept only the best solutions.</p>
                `,
                setIndex: i + 1,
                stage: 'purge'
            });
        }

        // Final step
        steps.push({
            title: "Final Solution",
            content: `
                <div class="decision">
                    Maximum Value: <span class="highlight">${solution.maxValue}</span><br>
                    Total Weight: <span class="highlight">${solution.totalWeight}</span><br>
                    Selected Items: <span class="highlight">${solution.selectedItems.join(', ')}</span>
                </div>
                <p>Algorithm completed successfully!</p>
            `,
            setIndex: n,
            stage: 'final'
        });
    }

    // Format set for display
    function formatSet(solutionSet) {
        return solutionSet.map(sol => `(${sol.value},${sol.weight})`).join(', ');
    }

    // Create DP table
    function generateDPTable(setIndex, stage) {
        if (!sets || sets.length === 0) {
            return '<p class="instruction">Click "Solve" to generate sets</p>';
        }

        let tableHTML = '<table class="dp-table">';
        tableHTML += '<tr><th class="header-cell">#</th><th>Items</th><th>Value</th><th>Weight</th></tr>';
        
        const currentSet = sets[setIndex] || [];
        
        // Find best solution for highlighting
        let bestSolution = null;
        if (stage === 'final' && currentSet.length > 0) {
            bestSolution = currentSet[0];
            for (let sol of currentSet) {
                if (sol.value > bestSolution.value) {
                    bestSolution = sol;
                }
            }
        }
        
        // Add rows to table
        currentSet.forEach((sol, index) => {
            let rowClass = '';
            
            // Highlight best solution
            if (stage === 'final' && bestSolution && 
                sol.value === bestSolution.value && sol.weight === bestSolution.weight) {
                rowClass = 'optimal';
            }
            
            tableHTML += `
                <tr class="${rowClass}">
                    <td class="header-cell">${index + 1}</td>
                    <td>[${sol.items.join(', ')}]</td>
                    <td>${sol.value}</td>
                    <td>${sol.weight}</td>   
                </tr>
            `;
        });
        
        tableHTML += '</table>';
        
        // Add explanation
        let explanation = '';
        if (setIndex === 0) {
            explanation = '<p><strong>Initial empty set</strong></p>';
        } else if (stage === 'final') {
            explanation = `<p><strong>Final Solution: Value=${solution.maxValue}, Weight=${solution.totalWeight}</strong></p>`;
        } else {
            explanation = `<p><strong>Set after ${setIndex} items</strong></p>`;
        }
        
        tableHTML += `<div class="table-explanation">${explanation}</div>`;
        
        return tableHTML;
    }

    // Navigation functions
    function showPreviousStep() {
        if (currentStep > 0) {
            currentStep--;
            updateStepDisplay();
        }
    }

    function showNextStep() {
        if (currentStep < steps.length - 1) {
            currentStep++;
            updateStepDisplay();
        }
    }

    function updateStepDisplay() {
        if (steps.length === 0) {
            stepVisualization.innerHTML = '<p class="instruction">Click "Solve" to start</p>';
            dpTableContainer.innerHTML = '<p class="instruction">Click "Solve" to generate sets</p>';
            return;
        }

        const step = steps[currentStep];
        
        // Update step content
        stepVisualization.innerHTML = `
            <div class="step-content">
                <h3>${step.title}</h3>
                ${step.content}
            </div>
        `;

        // Update DP table
        dpTableContainer.innerHTML = generateDPTable(step.setIndex, step.stage);

        // Update step info and buttons
        stepInfo.textContent = `Step: ${currentStep + 1}/${steps.length}`;
        prevBtn.disabled = currentStep === 0;
        nextBtn.disabled = currentStep === steps.length - 1;
    }

    // Reset everything
    function resetVisualization() {
        currentStep = 0;
        steps = [];
        solution = null;
        weights = [];
        values = [];
        capacity = 0;
        sets = [];
        
        // Reset display
        stepInfo.textContent = "Step: 0/0";
        stepVisualization.innerHTML = '<p class="instruction">Click "Solve" to start</p>';
        dpTableContainer.innerHTML = '<p class="instruction">Click "Solve" to generate sets</p>';
        
        // Clear results
        maxValueElement.textContent = "-";
        selectedItemsElement.textContent = "-";
        totalWeightElement.textContent = "-";
        
        // Disable buttons
        prevBtn.disabled = true;
        nextBtn.disabled = true;
    }

    // Initialize buttons as disabled
    prevBtn.disabled = true;
    nextBtn.disabled = true;
});