<script setup>
import { reactive, ref } from 'vue';
import { useOrdersStore } from '../stores/orders.js';
import { todayIso } from '../utils/format.js';

const store = useOrdersStore();

const form = reactive({ productName: '', quantity: '', dueDate: '' });
const errors = reactive({ productName: '', quantity: '', dueDate: '' });
const submitting = ref(false);
const formError = ref('');
const success = ref('');

// Client-side validation mirrors the API rules (the API re-validates everything).
function validate() {
  errors.productName = form.productName.trim() ? '' : 'Product name is required.';
  const qty = Number(form.quantity);
  errors.quantity =
    form.quantity === '' ? 'Quantity is required.'
    : !Number.isInteger(qty) || qty <= 0 ? 'Quantity must be a whole number greater than 0.'
    : qty > 1_000_000 ? 'Quantity must be at most 1,000,000.'
    : '';
  errors.dueDate = form.dueDate ? '' : 'Due date is required.';
  return !errors.productName && !errors.quantity && !errors.dueDate;
}

async function submit() {
  formError.value = '';
  success.value = '';
  if (!validate()) return;

  submitting.value = true;
  try {
    const order = await store.createOrder({
      productName: form.productName.trim(),
      quantity: Number(form.quantity),
      dueDate: form.dueDate,
    });
    success.value = `Order #${order.id} created.`;
    Object.assign(form, { productName: '', quantity: '', dueDate: '' });
  } catch (err) {
    // Map server field errors back onto the inputs.
    for (const d of err.details ?? []) if (d.field in errors) errors[d.field] = d.message;
    formError.value = err.details?.length ? 'Please fix the highlighted fields.' : err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <form class="card order-form" novalidate aria-labelledby="new-order-title" @submit.prevent="submit">
    <h2 id="new-order-title" class="card__title">New production order</h2>

    <div class="field">
      <label for="productName">Product name</label>
      <input
        id="productName"
        v-model="form.productName"
        type="text"
        maxlength="200"
        autocomplete="off"
        required
        :aria-invalid="Boolean(errors.productName)"
        aria-describedby="productName-error"
      />
      <p id="productName-error" class="field__error" role="alert">{{ errors.productName }}</p>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="quantity">Quantity</label>
        <input
          id="quantity"
          v-model="form.quantity"
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          required
          :aria-invalid="Boolean(errors.quantity)"
          aria-describedby="quantity-error"
        />
        <p id="quantity-error" class="field__error" role="alert">{{ errors.quantity }}</p>
      </div>

      <div class="field">
        <label for="dueDate">Due date</label>
        <input
          id="dueDate"
          v-model="form.dueDate"
          type="date"
          :min="todayIso()"
          required
          :aria-invalid="Boolean(errors.dueDate)"
          aria-describedby="dueDate-error"
        />
        <p id="dueDate-error" class="field__error" role="alert">{{ errors.dueDate }}</p>
      </div>
    </div>

    <button type="submit" class="btn btn--primary btn--block" :disabled="submitting">
      {{ submitting ? 'Creating…' : 'Create order' }}
    </button>
    <p v-if="formError" class="form-message form-message--error" role="alert">{{ formError }}</p>
    <p v-if="success" class="form-message form-message--success" role="status">{{ success }}</p>
  </form>
</template>
