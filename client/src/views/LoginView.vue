<script setup>
import { reactive, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const mode = ref('login'); // 'login' | 'register'
const form = reactive({ name: '', email: '', password: '' });
const error = ref('');
const busy = ref(false);
const isRegister = computed(() => mode.value === 'register');

async function submit() {
  error.value = '';
  if (!form.email || !form.password) {
    error.value = 'Email and password are required.';
    return;
  }
  if (isRegister.value && form.password.length < 8) {
    error.value = 'Password must be at least 8 characters.';
    return;
  }
  busy.value = true;
  try {
    if (isRegister.value) await auth.register(form.email, form.password, form.name);
    else await auth.login(form.email, form.password);
    router.replace(typeof route.query.redirect === 'string' ? route.query.redirect : { name: 'dashboard' });
  } catch (err) {
    error.value = err.details?.length ? err.details.map((d) => d.message).join(' ') : err.message;
  } finally {
    busy.value = false;
  }
}

function toggleMode() {
  mode.value = isRegister.value ? 'login' : 'register';
  error.value = '';
}
</script>

<template>
  <main id="main" class="auth-page">
    <form class="card auth-card" novalidate aria-labelledby="auth-title" @submit.prevent="submit">
      <div class="auth-brand"><img src="/favicon.svg" alt="" width="36" height="36" /><strong>SuDu AI</strong></div>
      <h1 id="auth-title" class="card__title">{{ isRegister ? 'Create an account' : 'Sign in' }}</h1>
      <p class="muted">Production order dashboard for floor managers.</p>

      <div v-if="isRegister" class="field">
        <label for="name">Name <span class="muted">(optional)</span></label>
        <input id="name" v-model="form.name" type="text" autocomplete="name" />
      </div>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="form.email" type="email" autocomplete="email" required />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="form.password"
          type="password"
          :autocomplete="isRegister ? 'new-password' : 'current-password'"
          required
        />
      </div>

      <p v-if="error" class="form-message form-message--error" role="alert">{{ error }}</p>

      <button type="submit" class="btn btn--primary btn--block" :disabled="busy">
        {{ busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in' }}
      </button>
      <button type="button" class="link-button" @click="toggleMode">
        {{ isRegister ? 'Already have an account? Sign in' : 'New here? Create an account' }}
      </button>
      <p v-if="!isRegister" class="muted hint">Demo login: <code>demo@sudu.ai</code> / <code>demo12345</code></p>
    </form>
  </main>
</template>
