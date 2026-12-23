import { ref } from 'vue';

// Shared across pages; opens the same dialog without changing the route.
export const calculatorRequested = ref(false);

export function openCalculator() {
  calculatorRequested.value = true;
}

export function closeCalculator() {
  calculatorRequested.value = false;
}
