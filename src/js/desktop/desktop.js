
// JavaScriptファイルをインポート
import '../common/index.js';
import { checkCondition, checkConditionForCnahge } from './checkCondition.js';
import { authenticatePlugin } from '../Authorization/index.ts';

jQuery.noConflict();

(($, PLUGIN_ID) => {
  'use strict';
  //===========================================================================================認証================================================================//
  // 「ラップ＆イベント登録」
  const authenticatedEditShow = createAuthenticatedHandler(onEditCreateShow, 'app.record.edit.show', true);
  const authenticatedCreateShow = createAuthenticatedHandler(onEditCreateShow, 'app.record.create.show', true);
  const authenticatedIndexEdit = createAuthenticatedHandler(onEditCreateShow, 'app.record.index.edit.show', true);
  const authenticatedCreateSubmit = createAuthenticatedHandler(onSubmit, 'app.record.create.submit', true);
  const authenticatedEditSubmit = createAuthenticatedHandler(onSubmit, 'app.record.edit.submit', true);
  const authenticatedIndexEditSubmit = createAuthenticatedHandler(onSubmit, 'app.record.index.edit.submit', true);
  const authenticatedDetailShow = createAuthenticatedHandler(onDetailShow, 'app.record.detail.show', true);

  // kintoneイベント登録
  kintone.events.on('app.record.edit.show', authenticatedEditShow);
  kintone.events.on('app.record.create.show', authenticatedCreateShow);
  kintone.events.on('app.record.index.edit.show', authenticatedIndexEdit);
  kintone.events.on('app.record.create.submit', authenticatedCreateSubmit);
  kintone.events.on('app.record.edit.submit', authenticatedEditSubmit);
  kintone.events.on('app.record.index.edit.submit', authenticatedIndexEditSubmit);
  kintone.events.on('app.record.detail.show', authenticatedDetailShow);

  // 認証チェック付きイベントハンドラーラッパー（関数宣言）
  function createAuthenticatedHandler(handler, eventType, updateUIOnError = false) {
    return async function (event) {
      try {
        if (eventType === 'app.record.edit.show' || eventType === 'app.record.create.show') {
          $('body').append($('<div>').attr('id', 'ec5006_edit_grayed_out').css({ 'background-color': 'rgba(0, 0, 0, 0.5)', 'position': 'fixed', 'top': '0px', 'left': '0', 'width': '100%', 'height': '100%' }))
        }
        const authResult = await authenticatePlugin(PLUGIN_ID, true, {
          useToast: true,
          useGroupedNotifications: false,
          showLoading: true,
        }, eventType, $);

        if (!authResult.success) {
          console.warn(`プラグインの認証に失敗しました。${eventType}の処理を中断します。`);
          // 一覧画面などUIの差し替えが必要ならここで実施（任意）
          if (updateUIOnError && eventType === 'app.record.index.show') {
            const root = document.getElementById('your_root_element_id');
            if (root) {
              root.innerHTML = '<div class="auth-warning"><h3>🚫 認証エラー</h3></div>';
            }
          }
          $('#ec5006_edit_grayed_out').remove()
          return event;
        }
        $('#ec5006_edit_grayed_out').remove()

        // 認証成功時のみ元のハンドラーへ
        return await handler(event);
      } catch (error) {
        console.error(`${eventType}の認証処理中にエラーが発生しました:`, error);
        if (updateUIOnError && eventType === 'app.record.index.show') {
          const root = document.getElementById('your_root_element_id');
          if (root) {
            root.innerHTML = '<div class="auth-error"><h3>⚠️ 認証処理エラー</h3></div>';
          }
        }
        $('#ec5006_edit_grayed_out').remove()
        return event;
      }
    };
  }
  //========================================================================================認証ここまで============================================================//

  const CONF = kintone.plugin.app.getConfig(PLUGIN_ID); //プラグインの設定を獲得
  const events = [];

  if (!CONF) {
    return false;
  }

  let FIELD_ROW_NUM;  //フィールド制御設定の行数
  FIELD_ROW_NUM = CONF.field_row_number ? Number(CONF.field_row_number) : 0;

  for (let i = 1; i <= FIELD_ROW_NUM; i++) {
    CONF['field_row' + i] = JSON.parse(CONF['field_row' + i]);
    if (CONF['field_row' + i].field && CONF['field_row' + i].type && CONF['field_row' + i].value) {
      //設定にfield、type、valueがある場合、値を動作する形に置き換える
      if (i === 1) {
        //設定1つ目の時、インフォメーションを表示
        kintone.showNotification('INFO', 'フィールド制御プラグインがアップデートされました。再度設定を行ってください。')
      }
      //条件を置き換える
      CONF['field_row' + i].condition_field = [{
        field: CONF['field_row' + i].field,
        condition: CONF['field_row' + i].type,
        value: CONF['field_row' + i].value
      }]

      //変更フィールドの設定を置き換える
      for (let j = 0; j < CONF['field_row' + i].targetfield.length; j++) {
        CONF['field_row' + i].targetfield[j] = {
          field: CONF['field_row' + i].targetfield[j],
          required: CONF['field_row' + i].required === '0' ? false : true
        }
      }
    }

    /** @type {object} フィールド制御の設定 */
    const config = CONF['field_row' + i].condition_field;

    config.forEach((e) => {
      if (events.indexOf('app.record.edit.change.' + e.field) === -1) {
        events.push('app.record.edit.change.' + e.field, 'app.record.create.change.' + e.field, 'app.record.index.edit.change.' + e.field)
      }
    })
  }

  /**
 * どのフィールド制御をするかの判定
 * @param {object} record レコード
 * @param {Object} config プラグイン設定の内容
 * @param {String} field 制御対象のフィールド
 * @param {Boolean} result 入力値が条件に合っているかの判定結果 
 * @param {string} type 表示されている画面
 * @author 髙井
 * 
 * ===================================
 * 修正日：2025/11/07 ver0.1.2
 * 一覧画面で表示を行えるように修正
*/
  const changeFieldElement = (record, config, field, result, type) => {
    if (config.operation === '0') { //指定動作が「フィールドの非表示」の時
      if (type.indexOf('app.record.index') === -1) {
        //表示画面がレコード一覧ではないとき
        kintone.app.record.setFieldShown(field, !result);  //フィールド非表示 
      } else {
        //表示画面がレコード一覧の時、フィールドのidを取得して非表示
        let FORM_DATA = cybozu.data.page['FORM_DATA'];
        //普通のフィールドを取得
        let fieldList = FORM_DATA.schema.table.fieldList;
        for (let fieldId of Object.keys(fieldList)) {
          if (fieldList[fieldId].var === field) {
            //フィールドコードとid二飛もずいているフィールドコードが同じとき
            if(result){
              //resultがtrueの時非表示
              $(`.value-${fieldId} input`).hide()
            } else{
              //resultがfalseの時表示
              $(`.value-${fieldId} input`).show()
            }
            break;
          }
        }
      }
    } else if (config.operation === '1') { //指定動作がフィールドの入力不可の時
      record[field].disabled = result;  //入力不可
    }
  };

  /**
   * レコード編集、作成画面を開いたときにフィールド制御を行う
   * @param {Object} event レコードの内容
   * @author 髙井
   * 
   * 修正日：2025/10/02 ver0.1.2
   */
  const startShowEditAndCreate = async (event) => {
    try {
      const record = event.record
      for (let i = 1; i <= FIELD_ROW_NUM; i++) {  //フィールド制御設定の行数分forループ
        /** @type {object} フィールド制御の設定 */
        const config = CONF['field_row' + i];

        /** @type {boolean} フィールド制御の条件結果 */
        let result = await checkCondition(config, record)

        for (let j = 0; j < config.targetfield.length; j++) { //変更フィールドが設定されている数だけループ
          changeFieldElement(record, config, config.targetfield[j].field, result, event.type);  //変更フィールドに変更を反映
        }
      }
    } catch (error) {
      console.error(error.name);
      console.error(error.message);
      console.error(error.stack);
    }
  };

  /**
   * レコード編集、追加画面で条件フィールドが変更されたとき、フィールド制御を行う
   * @param {string} fieldCode 変更されたフィールドのフィールドコード
   * @param {Object} event レコードの内容
   * @author 髙井
   * 
   * 修正日：2025/10/02 ver0.1.2
   * ====================================
   * 修正日：2025/11/07
   * async/awaitの動作を削除
   * 非同期を使わずにフィールド制御できるようにする
  */
  const checkEditOrCreateConditionFormat = (fieldCode, event) => {
    try {
      const record = event.record
      for (let i = 1; i <= FIELD_ROW_NUM; i++) {  //フィールド制御設定の行数分forループ
        /** @type {object} フィールド制御の設定 */
        const config = CONF['field_row' + i];

        config.condition_field.forEach(async e => {
          if (e.field === fieldCode) {
            //変更されたフィールドコードが条件内にあった時、フィールド制御を行う
            /** @type {boolean} フィールド制御の条件結果 */
            let result = checkConditionForCnahge(config, record)

            for (let j = 0; j < config.targetfield.length; j++) { //変更フィールドが設定されている数だけループ
              changeFieldElement(record, config, config.targetfield[j].field, result, event.type);  //変更フィールドに変更を反映
            }
          }
        })
      }
      // return event
    } catch (error) {
      console.error(error.name);
      console.error(error.message);
      console.error(error.stack);
    }
  };

  /**
   * 詳細画面でのフィールド制御を設定する
   * @param {Object} record フィールドのレコード
   * @author 髙井
   * 
   * 修正日：2025/10/02 ver0.1.2
  */
  const checkDetailConditionFormat = async (record) => {
    try {
      for (let i = 1; i <= FIELD_ROW_NUM; i++) {  //フィールド制御設定の行数分forループ

        /** @type {object} フィールド制御の設定 */
        let config = CONF['field_row' + i];
        if (config.operation !== '0') {
          // フィールドを入力不可を選択している場合、処理を飛ばす
          continue;
        }

        /** @type {boolean} フィールド制御の条件結果 */
        let result = await checkCondition(config, record)

        for (let j = 0; j < config.targetfield.length; j++) { //変更フィールドの数だけループ
          /** @type {object} フィールドの要素*/
          let el_text = kintone.app.record.getFieldElement(config.targetfield[j].field);
          if (!el_text) {  //書式条件フィールドがない場合
            continue; //後の処理を飛ばす
          }

          //フィールドの表示、非表示を切り替える
          kintone.app.record.setFieldShown(config.targetfield[j].field, !result);
        }
      }
    } catch (error) {
      console.error(error.name);
      console.error(error.message);
      console.error(error.stack);
    }
  };

  /**
   * 保存した時、必須項目に値が入っているかをチェックする
   * @param {Object} event レコードの情報
   * @author 髙井
   * 
   * 修正日：2025/10/02 ver0.1.2
   */
  const checkSave = async (event) => {
    try {
      /** @type {object} 表示中のレコードの情報*/
      const record = event.record;

      for (let i = 1; i <= FIELD_ROW_NUM; i++) {
        /** @type {object} フィールド制御の設定 */
        let config = CONF['field_row' + i];

        /** @type {Array} 変更するフィールド */
        let targetfield = config.targetfield;
        /** @type {boolean} フィールド制御の条件結果 */
        let result = await checkCondition(config, record);

        if (!result) {
          //結果がfalse(フィールドが表示、入力可)の時
          for (let j = 0; j < targetfield.length; j++) {
            if (!targetfield[j].required) {
              //対象のフィールドの必須項目設定がfalseの時、処理を飛ばす
              continue;
            }

            /** @type {string} 変更対象のフィールド */
            const field = targetfield[j].field

            //フィールドタイプで比較
            switch (record[field].type) {
              case 'FILE': //添付ファイル
                /** @type {number} 添付ファイルフィールドにあるファイルの数 */
                const count = document.getElementsByClassName('plupload_file_name').length;
                if (count === 0) {
                  //ファイルが0この場合、エラーを表示する
                  event.error = '必須項目が入力されていません';
                  record[field].error = '必須項目です';
                }
                break;

              case 'MULTI_SELECT': //複数選択
              case 'CHECK_BOX': //チェックボックス
              case 'USER_SELECT': //ユーザー選択
              case 'GROUP_SELECT': //グループ選択
              case 'ORGANIZATION_SELECT': //組織選択
                if (record[field].value.length === 0) {
                  //フィールドに値が入っていないとき、エラーを返す
                  event.error = '必須項目が入力されていません';
                  record[field].error = '必須項目です'
                }
                break;

              case 'RICH_TEXT': //リッチエディタ
                if (record[field].value.replace("<div>", "").replace(/<div>/g, "").replace(/<("[^"]*"|'[^']*'|[^'">])*>/g, "") === '') {
                  //(htmlのタグを除いた)フィールドに値が履いていないとき、エラーを返す
                  event.error = '必須項目が入力されていません';
                  record[field].error = '必須項目です';
                }
                break;

              default:
                if (record[field].value === undefined || record[field].value === '' || record[field].value === null) {
                  //フィールドに値が入っていないとき、エラーを返す
                  event.error = '必須項目が入力されていません';
                  record[field].error = '必須項目です';
                }
                break;
            }
          }
        }
      }
    } catch (error) {
      console.error(error.name)
      console.error(error.message)
      console.error(error.stack)
    }
  };

  /**
   * 表示するときフィールドを入力不可、非表示にする
   * @param {object} record 表示しているレコード
   * @author 髙井
   * 作成日：2025/10/01 ver0.1.2
   */
  const hideFields = (record) => {
    for (let i = 1; i <= FIELD_ROW_NUM; i++) {
      CONF['field_row' + i].targetfield.forEach(function (e) {
        if (CONF['field_row' + i].operation === '0') {
          //動作が「非表示にする」の時、フィールドを非表示にする
          kintone.app.record.setFieldShown(e.field, false);
        } else {
          //動作が「入力不可にする」の時、フィールドを入力不可にする
          record[e.field].disabled = true;
        }
      })
    }
  }

  /**
   * 詳細画面が開かれている
   */
  async function onDetailShow(event) {
    if (!event.record || FIELD_ROW_NUM === 0) {
      //レコードがないもしくはプラグインの設定がない場合、処理を終える
      return event;
    }
    hideFields(event.record) //フィールドを非表示、入力不可にする
    checkDetailConditionFormat(event.record); //フィールド制御を行う
    return event;
  }

  //レコード編集、追加、インライン編集が開かれているとき
  async function onEditCreateShow(event) {
    if (FIELD_ROW_NUM === 0) {
      //プラグインの設定がない場合、処理を終える
      return event;
    }
    hideFields(event.record); //フィールドを非表示、入力不可にする
    await startShowEditAndCreate(event); //フィールド制御を行う

    return event;
  }

  // 条件フィールドが変更されたとき
  kintone.events.on(events, (event) => {
    /** @type {string} 変更されたフィールドのフィールドコード */
    const changeField = event.type.replace(/\w+\./g, '');
    checkEditOrCreateConditionFormat(changeField, event); //フィールド制御を行う

    return event;
  })

  async function onSubmit(event) {
    if (FIELD_ROW_NUM === 0) {
      //プラグインの設定がない場合、処理を終える
      return event;
    }
    await checkSave(event); //入力値をチェック

    return event;
  }

})(jQuery, kintone.$PLUGIN_ID);