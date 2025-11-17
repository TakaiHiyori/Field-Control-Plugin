import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

// manifest.jsonからプラグイン名を取得し、名前空間識別子を生成する関数
function getPluginNamespace() {
  try {
    // manifest.jsonの読み込み
    const manifestPath = path.resolve(__dirname, 'src/manifest.json');
    const manifestContent = fs.readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(manifestContent);

    // 日本語名または英語名から識別子を生成
    const pluginName = manifest.name.ja || manifest.name.en || 'sample-plugin';

    // 名前空間に使える形式に変換（空白を削除し、英数字以外を除去）
    const namespace =
      pluginName
        .replace(/[^\w\s\u3000-\u9FFF]/g, '') // 特殊文字を削除
        .replace(/[\s\u3000]+/g, '') // 空白を削除
        .replace(/[^\w]/g, '') + // 英数字とアンダースコア以外を削除
      '_' +
      Date.now().toString().slice(-6); // 一意性を確保するための数字を追加

    return namespace;
  } catch (error) {
    console.error('マニフェストファイルの読み込みに失敗しました:', error);
    // フォールバック名前空間
    return 'LookupDynamicPlugin_' + Date.now().toString().slice(-6);
  }
}

// プラグイン固有の名前空間を定義
const PLUGIN_NAMESPACE = getPluginNamespace();
console.log('プラグイン名前空間:', PLUGIN_NAMESPACE);

export default defineConfig(async ({ mode }) => {
  // ビルドするターゲットを決定
  const isProdConfig = mode === 'production.config';
  const isProdDesktop = mode === 'production.desktop';
  const isProdMobile = mode === 'production.mobile';
  const isConfig = mode === 'config' || isProdConfig;
  const isDesktop = mode === 'desktop' || isProdDesktop;
  const isMobile = mode === 'mobile' || isProdMobile;
  const shouldObfuscate = process.env.OBFUSCATE !== '0';

  // 難読化の設定（Config 用: やや強め）
  const obfuscatorOptionsConfig = {
    compact: true,
    controlFlowFlattening: false, // パフォーマンスのため一旦無効化（必要なら後で有効化）
    controlFlowFlatteningThreshold: 0.5,
    deadCodeInjection: false, // パフォーマンスのため一旦無効化
    deadCodeInjectionThreshold: 0.2,
    debugProtection: false,
    disableConsoleOutput: false,
    identifierNamesGenerator: 'hexadecimal',
    log: false,
    numbersToExpressions: false,
    renameGlobals: false,
    selfDefending: false,
    simplify: true,
    splitStrings: true,
    splitStringsChunkLength: 10,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayEncoding: ['base64'],
    stringArrayIndexShift: true,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayWrappersCount: 1,
    stringArrayWrappersChainedCalls: true,
    stringArrayWrappersParametersMaxCount: 4,
    stringArrayWrappersType: 'function',
    stringArrayThreshold: 0.4,
    transformObjectKeys: false,
    unicodeEscapeSequence: false,
  };

  // 難読化の設定（Desktop 用: やや強め）
  const obfuscatorOptionsDesktop = {
    compact: true,
    controlFlowFlattening: false,
    deadCodeInjection: false,
    debugProtection: false,
    disableConsoleOutput: false,
    identifierNamesGenerator: 'hexadecimal',
    log: false,
    numbersToExpressions: false,
    renameGlobals: false,
    selfDefending: false,
    simplify: true,
    splitStrings: true,
    splitStringsChunkLength: 10,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayEncoding: ['base64'],
    stringArrayIndexShift: false,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayWrappersCount: 1,
    stringArrayWrappersChainedCalls: false,
    stringArrayWrappersParametersMaxCount: 2,
    stringArrayWrappersType: 'function',
    stringArrayThreshold: 0.2,
    transformObjectKeys: false,
    unicodeEscapeSequence: false,
  };

    // 難読化の設定（mobile 用: やや強め）
  const obfuscatorOptionsMobile = {
    compact: true,
    controlFlowFlattening: false,
    deadCodeInjection: false,
    debugProtection: false,
    disableConsoleOutput: false,
    identifierNamesGenerator: 'hexadecimal',
    log: false,
    numbersToExpressions: false,
    renameGlobals: false,
    selfDefending: false,
    simplify: true,
    splitStrings: true,
    splitStringsChunkLength: 10,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayEncoding: ['base64'],
    stringArrayIndexShift: false,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayWrappersCount: 1,
    stringArrayWrappersChainedCalls: false,
    stringArrayWrappersParametersMaxCount: 2,
    stringArrayWrappersType: 'function',
    stringArrayThreshold: 0.2,
    transformObjectKeys: false,
    unicodeEscapeSequence: false,
  };

  // プラグイン配列を作成
  const plugins = [
    react({
      jsxRuntime: 'automatic',
    }),
  ];

  // 最終バンドルに対する後処理型の難読化）
  const createPostObfuscatePlugin = (targetFile, options) => ({
    name: 'post-obfuscate-bundle',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_options, bundle) {
      try {
        for (const fileName of Object.keys(bundle)) {
          const chunk = bundle[fileName];
          if (chunk && chunk.type === 'chunk' && chunk.fileName === targetFile) {
            const mod = await import('javascript-obfuscator');
            const obfuscateFn = mod.obfuscate || mod.default?.obfuscate;
            if (typeof obfuscateFn !== 'function') {
              console.warn('javascript-obfuscator の解決に失敗しました');
              return;
            }
            const beforeSizeKB = (chunk.code.length / 1024).toFixed(1);
            const start = Date.now();
            const result = obfuscateFn(chunk.code, { ...options });
            chunk.code = result.getObfuscatedCode();
            const took = ((Date.now() - start) / 1000).toFixed(1);
            const afterSizeKB = (chunk.code.length / 1024).toFixed(1);
            console.log(
              `[post-obfuscate] ${targetFile} を難読化しました (size ${beforeSizeKB}KB -> ${afterSizeKB}KB, ${took}s)`
            );
          }
        }
      } catch (e) {
        console.error('[post-obfuscate] 難読化後処理でエラー:', e);
      }
    },
  });

  // 共通の設定
  const commonConfig = {
    plugins,
    define: {
      'process.env': {
        NODE_ENV: JSON.stringify('production'),
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom'],
    },
    esbuild: {
      // Reactコンポーネント以外の圧縮を制限
      minifyIdentifiers: false, // 変数名・関数名の短縮化を無効化
      minifySyntax: true, // 構文の最適化は維持
      minifyWhitespace: true, // 空白の削除は維持
    },
  };

  // config画面用の設定
  if (isConfig) {
    return {
      ...commonConfig,
      build: {
        outDir: 'src/dist',
        emptyOutDir: false,
        lib: {
          entry: path.resolve(__dirname, 'src/js/config/config.js'),
          formats: ['umd'], // ES形式からUMD形式に変更
          name: `${PLUGIN_NAMESPACE}_Config`, // プラグイン名から生成した名前空間を設定
          fileName: () => 'config_bundled.js',
        },
        rollupOptions: {
          plugins:
            isProdConfig && shouldObfuscate
              ? [createPostObfuscatePlugin('config_bundled.js', obfuscatorOptionsConfig)]
              : [],
          output: {
            extend: false, // グローバル変数の衝突を避けるため
            inlineDynamicImports: true,
            assetFileNames: (assetInfo) => {
              if (assetInfo.name.endsWith('.css')) {
                return 'config_style.css';
              }
              return 'assets/[name]-[hash][extname]';
            },
            // 名前マングリングを制御
            preserveModules: false, // モジュール構造を保持しない
            minifyInternalExports: false, // 内部エクスポート名の最小化を無効化
          },
        },
      },
    };
  }

  // mobile画面用の設定
  if (isMobile) {
    return {
      ...commonConfig,
      build: {
        outDir: 'src/dist',
        emptyOutDir: false,
        lib: {
          entry: path.resolve(__dirname, 'src/js/mobile/mobile.js'),
          formats: ['umd'], // ES形式からUMD形式に変更
          name: `${PLUGIN_NAMESPACE}_Mobile`, // プラグイン名から生成した名前空間を設定
          fileName: () => 'mobile_bundled.js',
        },
        rollupOptions: {
          plugins:
            isProdMobile && shouldObfuscate
              ? [createPostObfuscatePlugin('mobile_bundled.js', obfuscatorOptionsMobile)]
              : [],
          output: {
            extend: false, // グローバル変数の衝突を避けるため
            inlineDynamicImports: true,
            assetFileNames: (assetInfo) => {
              if (assetInfo.name.endsWith('.css')) {
                return 'mobile_style.css';
              }
              return 'assets/[name]-[hash][extname]';
            },
            // 名前マングリングを制御
            preserveModules: false, // モジュール構造を保持しない
            minifyInternalExports: false, // 内部エクスポート名の最小化を無効化
          },
        },
      },
    };
  }

  // desktop画面または両方ビルド用の共通設定
  const desktopBuildConfig = {
    ...commonConfig,
    build: {
      outDir: 'src/dist',
      emptyOutDir: false, // 前回のビルド結果を消さない
      lib: {
        // ライブラリモードに変更
        entry: path.resolve(__dirname, 'src/js/desktop/desktop.js'),
        formats: ['umd'],
        name: `${PLUGIN_NAMESPACE}_Desktop`,
        fileName: () => 'desktop_bundled.js',
      },
      rollupOptions: {
        plugins:
          isProdDesktop && shouldObfuscate
            ? [createPostObfuscatePlugin('desktop_bundled.js', obfuscatorOptionsDesktop)]
            : [],
        output: {
          extend: false,
          inlineDynamicImports: true,
          assetFileNames: (assetInfo) => {
            if (assetInfo.name.endsWith('.css')) {
              return 'desktop_style.css';
            }
            return 'assets/[name]-[hash][extname]';
          },
          // 名前マングリングを制御
          preserveModules: false, // モジュール構造を保持しない
          minifyInternalExports: false, // 内部エクスポート名の最小化を無効化
        },
      },
    },
  };

  // desktop画面用の設定
  if (isDesktop) {
    return desktopBuildConfig;
  }

  // 両方ビルドの場合（デフォルト）
  return desktopBuildConfig;
});
