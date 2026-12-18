import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    // まず親ディレクトリの.envを読み込み、次に現在のディレクトリの.env.localで上書き
    const parentEnv = loadEnv(mode, '..', '');
    const localEnv = loadEnv(mode, '.', '');
    const env = { ...parentEnv, ...localEnv };

    return {
      plugins: [react()],
      server: {
        port: 5179, // 画像生成エージェント専用ポート（factory用）
        // 5179が使用中なら別ポートへ逃げずに起動エラーにする。
        // 逃げるとメインアプリのボタン（5179固定）が別プロセスを開いて404になるため。
        strictPort: true,
        // メインアプリと同じく127.0.0.1に限定する。host: true（全アドレス）だと、
        // 別プロセスが127.0.0.1:5179を使っていても衝突せずに起動してしまい、strictPortが効かない。
        host: "127.0.0.1",
        fs: {
          strict: false
        }
      },
      assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg'],
      define: {
        // プロキシ化：実キーはブラウザバンドルへ焼き込まない（サーバー /api/gemini-proxy が保持）。
        // 後方互換のためダミー値のみ注入する（実キーは注入しないこと）。
        'process.env.API_KEY': JSON.stringify('gemini-image-agent-proxied-no-client-key'),
        'process.env.GEMINI_API_KEY': JSON.stringify('gemini-image-agent-proxied-no-client-key'),
        // APIサーバーのURL（画像エージェントはプロキシ未設定のため常に直接アクセス）
        'import.meta.env.VITE_API_URL': JSON.stringify('http://localhost:3002/api'),
        'import.meta.env.VITE_INTERNAL_API_KEY': JSON.stringify(env.VITE_INTERNAL_API_KEY),
        // WordPress設定（認証情報はサーバー側で管理、デフォルト値のみ）
        'import.meta.env.VITE_WP_DEFAULT_POST_STATUS': JSON.stringify(
          env.WP_DEFAULT_POST_STATUS || env.VITE_WP_DEFAULT_POST_STATUS || 'draft'
        )
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
