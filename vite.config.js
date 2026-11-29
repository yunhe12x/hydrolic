import {defineConfig} from 'vite';
export default defineConfig({base:process.env.GITHUB_PAGES==='true'?'/hydrolic/':'/',build:{chunkSizeWarningLimit:900},server:{host:'127.0.0.1'}});
