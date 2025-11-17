jQuery.noConflict();

(($, PLUGIN_ID) => {
    'use strict';

    let CONFIG = kintone.plugin.app.getConfig(PLUGIN_ID); //プラグインの設定を獲得

    if(!CONFIG){
        return false;
    }

    let FIELD_ROW_NUM;  //フィールド制御設定の行数

    /**
     * プラグインの設定を再設定されたときの書式条件の更新
     * @param {再設定前のプラグインの設定} old_conf  
     * @returns 新しいプラグインの設定
    */
    const convertOldConfigtoNewConfig = (old_conf) => { 
      CONFIG.body_field = JSON.parse(CONFIG.body_field);  //CONFIG.body_fieldにオブジェクトを代入 JSONとして解析されたCONF.body_fieldを文字列のJavaScriptのオブジェクトとして構築する
      FIELD_ROW_NUM = 10;  //フィールド制御設定の行数を代入

      const new_conf = {}; //新しい設定を格納する
      new_conf.field_row_number = old_conf.line_number;  //フィールド制御設定の行数を獲得

      for (let i = 1; i < Number(old_conf.line_number) + 1; i++) {  //行数分ループを回す
        new_conf['field_row' + i] = {};
        new_conf['field_row' + i].operation = old_conf.body_field['tcolor_field_' + i].value;  //指定動作を取得
        new_conf['field_row' + i].field = old_conf.body_field['cfield_field_' + i].value;  //動作条件フィールドのフィールドコードを獲得
        new_conf['field_row' + i].type = old_conf.body_field['ctype_field_' + i].value;  //条件式を獲得
        new_conf['fieldrow' + i].value = old_conf.body_field['cvalue_field_' + i].value;  //条件値を獲得
        new_conf['field_row' + i].targetfield = old_conf.body_field['tfield_field_' + i].value;  //変更対象フィールドを獲得
      }
      return new_conf; //新しい設定を獲得
    };

    if (!Object.prototype.hasOwnProperty.call(CONFIG, 'line_number')) {  //CONFIGのline_numberに値がない場合
      FIELD_ROW_NUM = Number(CONFIG.field_row_number);  //フィールド制御設定の行数を獲得
    for (let t = 1; t < FIELD_ROW_NUM + 1; t++) {  //フィールド制御設定の行数回だけforループ
        CONFIG['field_row' + t] = JSON.parse(CONFIG['field_row' + t]);  //JSONで読み込んだオブジェクトをJavaScriptの文字列として代入
    }
    }else { //CONFINGにあるline_numberを呼び出せるとき
        CONFIG = convertOldConfigtoNewConfig(CONFIG);  //プラグイン設定の再設定
    }
    
    /**
     * どのフィールド制御をするかの判定
     * @param {レコード} record 
     * @param {プラグイン設定の内容} row_obj 
     * @param {制御対象のフィールド} targetfield 
     * @param {入力値が条件に合っているかの判定結果} result 
    */
    const changeFieldElement = (record, row_obj, targetfield, result) => {
      if(row_obj.operation === '0'){ //指定動作が「フィールドの非表示」の時
        setFieldHiddon(targetfield, result); //フィールドの非表示
      }else{ //指定動作がフィールドの入力不可の時
        setFieldNotInput(record, targetfield, result); //フィールドを入力不可にする
      }
    };

    /**
     * フィールドを非表示、表示を切り替える
     * @param {制御対象のフィールド} field 
     * @param {*入力値が条件に合っているかの判定結果} result 
    */
    const setFieldHiddon = (field, result) => {
      if(result){ //条件値の判定結果がtrueの時
        kintone.mobile.app.record.setFieldShown(field,false);  //フィールド非表示
      }else{ //条件値の判定結果がfalseの時
        kintone.mobile.app.record.setFieldShown(field,true);  //フィールド表示
      }
    };
      
    /**
     * フィールドの入力可、不可を切り替える
     * @param {レコード} record 
     * @param {*制御対象のフィールド} field 
     * @param {*入力値が条件に合っているかの判定結果} result 
    */
    const setFieldNotInput = (record, field, result) => {
      if(result){ //判定結果がtrueの時
        record[field].disabled = true;  //入力不可
      }else{ //判定結果がfalseの時
        record[field].disabled = false; //入力可
      }
    };

    /**
     * 入力されたフィールドが条件に合っているかを確認する
     * @param {条件として設定されたアプリ内フィールドの入力値 } field 
     * @param {プラグインの条件値} value 
     * @param {プラグインの条件式} type 
     * @returns 条件に合っていればtrue、あっていなければfalseを返す
    */
    const checkFieldConditionFormat = (field, value, type) => {
      switch (type) {
        case 'match':  //条件式が「条件を含む」場合
          if(field === undefined){ //入力値がundfindの場合
            if(field === value){ //条件値もundfindの場合
              return true; //trueを返す
            }
          }else if (field.indexOf(value) !== -1) {  //条件値と入力値が一致している場合(入力値がundfindの場合indexOfで判定できない)
            return true;  //trueを返す
          }
          break;
        case 'unmatch':  //条件を含まない場合
          if(field === undefined){ //入力値がundfindの時
            if(field !== value){ //入力値が条件に合っているとき
              return true; //trueを返す
            }
          }else if (field.indexOf(value) === -1) {  //書式条件フィールドが条件値を含まない場合
            return true;  //trueを返す
          }
          break;
        default:
          return false; //どれにも当てはまらない場合、falseを返す
      }
      return false; //typeが入力されていない場合falseを返す
    };
      
    /**
     * 追加、編集画面でのフィールド制御を設定する
     * @param {フィールドのレコード} record 
    */
    const checkEditOrCreateConditionFormat = (record) => {
      let text_obj, field_obj; //プラグインの設定とレコードの内容を取得する変数
      
      for (let ti = 1; ti <= FIELD_ROW_NUM; ti++) {  //フィールド制御設定の行数分forループ
        text_obj = CONFIG['field_row' + ti]; //プラグイン設定を取得
        
        for(let fi = 0; fi < text_obj.targetfield.length; fi++){ //変更フィールドが設定されている数だけループ
        let result = true;  //条件の判定結果
        if(text_obj.type === 'match'){
          result = false;
        }
          field_obj = record[text_obj.field]; //条件フィールドをレコード内から取得
          if (field_obj.type === 'CHECK_BOX' || field_obj.type === 'MULTI_SELECT') {  //チェックボックスもしくは複数選択の場合
            for (let i = 0; i < field_obj.value.length; i++) {  //入力された値の数だけループ
              if(text_obj.value === null){
                text_obj.value = '';
                result = checkFieldConditionFormat(field_obj.value[i], text_obj.value, text_obj.type); //条件とあっているか判定する
                if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                  //条件が複数あり、入力された値も複数ある場合、ループ処理内で一度でもtrueになればシールド制御が反映されるように
                  break; //ループを抜ける
                }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                  //ループ処理の中で一度でもfalseになればフィールド制御が反映されるように
                  break; //ループを抜ける
                }
              }else{
                for(let v = 0; v < text_obj.value.length; v++){ //条件値の数だけループ
                  result = checkFieldConditionFormat(field_obj.value[i], text_obj.value[v], text_obj.type); //条件とあっているか判定する
                  if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                    //条件が複数あり、入力された値も複数ある場合、ループ処理内で一度でもtrueになればシールド制御が反映されるように
                    break; //ループを抜ける
                  }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                    //ループ処理の中で一度でもfalseになればフィールド制御が反映されるように
                    break; //ループを抜ける
                  }
                }
              }
              if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                break;//ループを抜ける
              }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                break;//ループを抜ける
              }
            }
            changeFieldElement(record,text_obj,text_obj.targetfield[fi], result);  //変更フィールドに変更を反映
            continue;
          }
          if(text_obj.value === null){ //条件値の値が空白の場合
            text_obj.value = ''; 
            result = checkFieldConditionFormat(field_obj.value, text_obj.value[v], text_obj.type); //条件とあっているか判定する
            if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
              break;//ループを抜ける
            }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
              break;//ループを抜ける
            }
          }else{
            for(let v = 0; v < Object.keys(text_obj.value).length; v++){ //条件値の値だけループ
              result = checkFieldConditionFormat(field_obj.value, text_obj.value[v], text_obj.type); //条件とあっているか判定する
              if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                break;//ループを抜ける
              }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                break;//ループを抜ける
              }
            }
          }
          changeFieldElement(record,text_obj,text_obj.targetfield[fi],result);  //変更フィールドに変更を反映
        }
      }
    };

    /**
     * 詳細画面でのフィールド制御を設定する
     * @param {フィールドのレコード} record 
    */
    const checkDetailConditionFormat = (record) => {  
      //プラグイン設定の変数、変更フィールドの値を取得する変数、アプリ内の条件フィールドの変数を定義
      let text_obj, el_text, field_obj; 
      
      for (let ti = 1; ti <= FIELD_ROW_NUM; ti++) {  //フィールド制御設定の行数分forループ
        text_obj = CONFIG['field_row' + ti];  //その行のプラグイン設定を取得 
        for(let fi = 0; fi < text_obj.targetfield.length; fi++){ //変更フィールドの数だけループ
          let result = true; //条件値の判定結果の変数
          if(text_obj.type === 'match'){
            result = false;
          }
          el_text = kintone.app.record.getFieldElement(text_obj.targetfield[fi]);  //書式変更フィールドの値を獲得  
          if (!el_text) {  //書式条件フィールドがない場合
              continue; //後の処理を飛ばす
          }
          if(text_obj.operation === '0'){ //動作の指定がフィールド非表示の時
            field_obj = record[text_obj.field]; //条件となるアプリ内フィールドの取得
            if (field_obj.type === 'CHECK_BOX' || field_obj.type === 'MULTI_SELECT') {  //チェックボックスもしくは複数選択の場合
              for (let i = 0; i < field_obj.value.length; i++) {  //フィールドの数分forループ
                if (field_obj.value === null) {  //フィールドに何も入力されていない場合
                  field_obj.value = '';  //値を空白にする
                  result = checkFieldConditionFormat(field_obj.value[i], text_obj.value, text_obj.type); //条件とあっているか判定
                    if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                      break;//ループを抜ける
                    }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                      break;//ループを抜ける
                    }
                }else{
                  for(let v = 0; v < Object.keys(text_obj.value).length; v++){ //条件値の数分ループ
                    result = checkFieldConditionFormat(field_obj.value[i], text_obj.value[v], text_obj.type); //条件とあっているか判定
                    if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                      break;//ループを抜ける
                    }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                      break;//ループを抜ける
                    }
                  }
                }
                if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                  break;//ループを抜ける
                }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                  break;//ループを抜ける
                }
              }
              setFieldHiddon(text_obj.targetfield[fi],result);  //変更フィールドに変更を反映
              continue; //後の処理を飛ばす
            }
            if(text_obj.value === null){ //条件値の値が空白の場合
              text_obj.value === ''; //undfindに犯行
              result = checkFieldConditionFormat(field_obj.value, text_obj.value, text_obj.type); //条件とあっているか判定
              setFieldHiddon(text_obj.targetfield[fi],result);  //変更フィールドに変更を反映
              continue
            }
            for(let v = 0; v < Object.keys(text_obj.value).length; v++){ //条件値の数だけループ
              result = checkFieldConditionFormat(field_obj.value, text_obj.value, text_obj.type); //条件とあっているか判定
              if(text_obj.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                break;//ループを抜ける
              }else if(text_obj.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                break;//ループを抜ける
              }
            }
            setFieldHiddon(text_obj.targetfield[fi],result);  //変更フィールドに変更を反映
          }
        }
      }
    };
    
    const checkSave = (event) => {
      const record = event.record;
      for (let i = 1; i <= FIELD_ROW_NUM; i++) {
        let config = CONFIG['field_row' + i];
        let field = config.field;
        let targetfield = config.targetfield;
        let result = true;
        let ifBreak = false;
        if(config.type === 'unmatch'){
          ifBreak = true;
        }
        
        if(config.required === '0'){

        for(let fi = 0; fi < targetfield.length; fi++){
          if (record[field].type === 'CHECK_BOX' || record[field].type === 'MULTI_SELECT') {  //チェックボックスもしくは複数選択の場合
            for(let v = 0; v < record[field].value.length; v++){ //条件値の数だけループ
              if(config.value === null){ //条件値の値が空白の場合
                config.value[v] = ''; //undfindに犯行
                result = checkFieldConditionFormat(record[field].value[v], config.value, config.type); //条件とあっているか判定する
                if(config.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                  ifBreak = true;
                  break; //ループを抜ける
                  //条件が複数あり、入力された値も複数ある場合、ループ処理内で一度でもtrueになればシールド制御が反映されるように
                }else if(config.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                  ifBreak = false;
                  break;
                  //ループ処理の中で一度でもfalseになればフィールド制御が反映されるように
                }
              }else{
                for(let i = 0; i < config.value.length; i++){
                  result = checkFieldConditionFormat(record[field].value[v], config.value[i], config.type); //条件とあっているか判定する
                  if(config.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                    ifBreak = true;
                    break; //ループを抜ける
                    //条件が複数あり、入力された値も複数ある場合、ループ処理内で一度でもtrueになればシールド制御が反映されるように
                  }else if(config.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                    ifBreak = false;
                    break;
                    //ループ処理の中で一度でもfalseになればフィールド制御が反映されるように
                  }
                }
                if(config.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                  ifBreak = true;
                  break; //ループを抜ける
                  //条件が複数あり、入力された値も複数ある場合、ループ処理内で一度でもtrueになればシールド制御が反映されるように
                }else if(config.type === 'unmatch' && !result){ //条件がunmatchで結果がfalseの場合
                  ifBreak = false;
                  break;
                  //ループ処理の中で一度でもfalseになればフィールド制御が反映されるように
                }
              }
            }

            if(!ifBreak){
              switch(record[targetfield[fi]].type){
                case 'FILE':
                  const count = document.getElementsByClassName('forms-file-gaia').length;
                  if(count === 0){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です';
                  }
                  break;

                case 'MULTI_SELECT':
                case 'CHECK_BOX':
                case 'USER_SELECT': //ユーザー選択
                case 'GROUP_SELECT':
                case 'ORGANIZATION_SELECT':
                  if(record[targetfield[fi]].value[0] === undefined || record[targetfield[fi]].value[0] === '' || record[targetfield[fi]].value[0] === null){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です'
                  }
                  break;

                case 'RICH_TEXT':
                  if(record[targetfield[fi]].value.replace("<div>","").replace(/<div>/g,"").replace(/<("[^"]*"|'[^']*'|[^'">])*>/g,"") === ''){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です';
                  }
                  break;

                default:
                  if(record[targetfield[fi]].value === undefined || record[targetfield[fi]].value === '' || record[targetfield[fi]].value === null || record[targetfield[fi]].value === '<div><br /></div>'){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です';
                  }
                  break;
              }
            }
          }else{
            if(config.value === null){ //条件値の値が空白の場合
              config.value = ''; //undfindに犯行
              result = checkFieldConditionFormat(record[field].value, config.value, config.type); //条件とあっているか判定する
              if(config.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                ifBreak = true;
                break;//ループを抜ける
              }else if(config.type === 'unmatch' && !result){ //条件がmatchで結果がtrueの場合
                ifBreak = false;
                break;//ループを抜ける
              }
            }else{
              for(let v = 0; v < Object.keys(config.value).length; v++){ //条件値の値だけループ
                result = checkFieldConditionFormat(record[field].value, config.value[v], config.type); //条件とあっているか判定する
                if(config.type === 'match' && result){ //条件がmatchで結果がtrueの場合
                  ifBreak = true;
                  break;//ループを抜ける
                }else if(config.type === 'unmatch' && !result){ //条件がmatchで結果がtrueの場合
                  ifBreak = false;
                  break;//ループを抜ける
                }
              }
            }

            if(!ifBreak){
              switch(record[targetfield[fi]].type){
                case 'FILE':
                  const count = document.getElementsByClassName('forms-file-gaia').length;
                  if(count === 0){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です';
                  }
                  break;

                case 'MULTI_SELECT':
                case 'CHECK_BOX':
                case 'USER_SELECT': //ユーザー選択
                case 'GROUP_SELECT':
                case 'ORGANIZATION_SELECT':

                  if(record[targetfield[fi]].value[0] === undefined || record[targetfield[fi]].value[0] === '' || record[targetfield[fi]].value[0] === null){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です'
                  }
                  break;

                case 'RICH_TEXT':
                  if(record[targetfield[fi]].value.replace("<div>","").replace(/<div>/g,"").replace(/<("[^"]*"|'[^']*'|[^'">])*>/g,"") === ''){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です';
                  }
                  break;

                default:
                  if(record[targetfield[fi]].value === undefined || record[targetfield[fi]].value === '' || record[targetfield[fi]].value === null){
                    event.error = '必須項目が入力されていません';
                    record[targetfield[fi]].error ='必須項目です'
                  }
                  break;
              }
            }
          }
          
        }
        }
      }
    };

    /**
     * 表示されている画面によって動作を変更する
     * @param {フィールドのレコード} record 
     * @param {表示されている画面} type 
     */
    const checkFieldType = (record, type) => {
      let text_obj; //プラグイン設定を取得する変数
      for (let ti = 1; ti <= FIELD_ROW_NUM; ti++) {  //文字条件書式の行数分forループ
        text_obj = CONFIG['field_row' + ti]; //プラグイン設定を取得
        if(type === 'Edit'){ //編集画面が開かれているとき
          checkEditOrCreateConditionFormat(record); //フィールド制御を行う
          kintone.events.on(['mobile.app.record.edit.change.'+text_obj.field],(event) => { //条件フィールドが変更されたとき
            checkEditOrCreateConditionFormat(event.record); //フィールド制御を行う
            return event;
          });
        }else if(type === 'Create'){ //追加画面が開かれているとき
          checkEditOrCreateConditionFormat(record); //フィールド制御を行う
          kintone.events.on(['mobile.app.record.create.change.'+text_obj.field],(event) => { //条件フィールドが変更されたとき
            checkEditOrCreateConditionFormat(event.record); //フィールド制御を行う
            return event;
          });
        }
      }
    };
 
    /**
     * 詳細画面が開かれている
     */
    kintone.events.on(['mobile.app.record.detail.show'],(event) => {
      if (!event.record) {  //レコードがない場合
        return;
      }
      checkDetailConditionFormat(event.record); //フィールド制御を行う
      return event;
    });

    /**
     * 追加画面が開かれているとき
     */
    kintone.events.on(['mobile.app.record.create.show'],(event) => {
      if (!event.record) {  //レコードがない場合
        return;
      }
      checkFieldType(event.record, 'Create'); //フィールド制御の判定を行う
      return event;
    });
    
    /**
     * 編集画面が開かれているとき
    */
   kintone.events.on(['mobile.app.record.edit.show'],(event) => {
     if (!event.record) {  //レコードがない場合
      return;
    }
    checkFieldType(event.record, 'Edit');//フィールド制御の判定を行う
    return event;
  });

  kintone.events.on(['mobile.app.record.create.submit', 'mobile.app.record.edit.submit'], (event) => {
    checkSave(event);
    
    return event;
  });
})(jQuery, kintone.$PLUGIN_ID);