
/**
 * フィールド制御の条件に合っているかを調べる
 * @param {object} config 設定内容
 * @param {object} record そのレコードの情報
 * @returns true|false
 * @author 髙井
 * 作成： 2025/10/1 ver0.1.2
 */
export const checkCondition = async (config, record) => {
  /** @type {boolean} 条件に合致しているかどうか */
  let result = true;
  /** @type {string} 0|1 条件のandもしくはorを取得 */
  const criteria = config.criteria
  /** @type {string} ログインユーザーのユーザーコード */
  const loginUser = kintone.getLoginUser().code

  for (let i = 0; i < config.condition_field.length; i++) {
    /** @type {object} フィールド制御の条件 */
    const conditionConfig = config.condition_field[i];
    if (conditionConfig.value === null) {
      //条件値がnullの場合、空白を入れる
      conditionConfig.value = [''];
    }

    switch (conditionConfig.field) {
      case 'loginUser': //ログインユーザーが条件の時
        if ((conditionConfig.condition === 'match' && conditionConfig.value.indexOf(loginUser) !== -1) ||
          (conditionConfig.condition === 'unmatch' && conditionConfig.value.indexOf(loginUser) === -1)) {
          result = true
        } else {
          result = false
        }
        break;

      case 'loginOrganization': //ログインユーザーの組織が条件の時
        const organizations = await kintone.user.getOrganizations(loginUser)
        console.log(organizations)

        for (let j = 0; j < organizations.length; j++) { //所属している組織がある数ループ
          const organization = organizations[j].organization.code;
          if ((conditionConfig.condition === 'match' && conditionConfig.value.indexOf(organization) !== -1) ||
            (conditionConfig.condition === 'unmatch' && conditionConfig.value.indexOf(organization) === -1)) {
            //条件:含む、で条件が含まれている、もしくは条件：含まないで条件が含まれていないとき、結果をtrueにする
            result = true;
            break;
          } else {
            //どの条件に当てはまらないとき、結果をfalseにする
            result = false;
          }
        }
        break;

      case 'loginGroup': //ログインユーザーのグループが条件の時
        const groups = await kintone.user.getGroups(loginUser);
        console.log(groups)

        for (let j = 0; j < groups.length; j++) { //所属している組織がある数ループ
          const group = groups[j].code;
          if ((conditionConfig.condition === 'match' && conditionConfig.value.indexOf(group) !== -1) ||
            (conditionConfig.condition === 'unmatch' && conditionConfig.value.indexOf(group) === -1)) {
            //条件:含む、で条件が含まれている、もしくは条件：含まないで条件が含まれていないとき、結果をtrueにする
            result = true;
            break;
          } else {
            //どの条件に当てはまらないとき、結果をfalseにする
            result = false;
          }
        }
        break;

      default: //ドロップダウン、ラジオボタン、チェックボックス、複数選択が条件の時
        if (record[conditionConfig.field].type === 'DROP_DOWN' || record[conditionConfig.field].type === 'RADIO_BUTTON') {
          if ((conditionConfig.condition === 'match' && conditionConfig.value.indexOf(record[conditionConfig.field].value) !== -1) ||
            (conditionConfig.condition === 'unmatch' && conditionConfig.value.indexOf(record[conditionConfig.field].value) === -1)) {
            //条件:含む、で条件が含まれている、もしくは条件：含まないで条件が含まれていないとき、結果をtrueにする
            result = true;
          } else {
            //どの条件に当てはまらないとき、結果をfalseにする
            result = false;
          }
        } else {
          if ((conditionConfig.condition === 'match' && conditionConfig.value.some((num) => record[conditionConfig.field].value.includes(num))) ||
            (conditionConfig.condition === 'unmatch' && !(conditionConfig.value.some((num) => record[conditionConfig.field].value.includes(num))))) {
            //条件:含む、で条件が含まれている、もしくは条件：含まないで条件が含まれていないとき、結果をtrueにする
            result = true;
          } else {
            //どの条件に当てはまらないとき、結果をfalseにする
            result = false;
          }
        }
        break;
    }

    if ((criteria === '1' && result) || (criteria === '0' && !result)) {
      //いずれかの条件を満たして結果がtrue、すべての条件を満たして結果がfalseの時、結果を返す
      return result;
    }
  }

  return result
}

/**
 * フィールドが変更されたときに条件を判定する(async/awaitが使えないため、別で作成)
 * @param {object} config 設定
 * @param {object} record レコード
 * @returns {boolean} 
 * @author 髙井
 * 作成日：2025/11/07 ver0.1.2
 */
export const checkConditionForCnahge = (config, record) => {
  /** @type {boolean} 条件に合致しているかどうか */
  let result = true;
  /** @type {string} 0|1 条件のandもしくはorを取得 */
  const criteria = config.criteria

  for (let i = 0; i < config.condition_field.length; i++) {
    /** @type {object} フィールド制御の条件 */
    const conditionConfig = config.condition_field[i];
    if (conditionConfig.value === null) {
      //条件値がnullの場合、空白を入れる
      conditionConfig.value = [''];
    }

    if (record[conditionConfig.field].type === 'DROP_DOWN' || record[conditionConfig.field].type === 'RADIO_BUTTON') {
      if ((conditionConfig.condition === 'match' && conditionConfig.value.indexOf(record[conditionConfig.field].value) !== -1) ||
        (conditionConfig.condition === 'unmatch' && conditionConfig.value.indexOf(record[conditionConfig.field].value) === -1)) {
        //条件:含む、で条件が含まれている、もしくは条件：含まないで条件が含まれていないとき、結果をtrueにする
        result = true;
      } else {
        //どの条件に当てはまらないとき、結果をfalseにする
        result = false;
      }
    } else {
      if ((conditionConfig.condition === 'match' && conditionConfig.value.some((num) => record[conditionConfig.field].value.includes(num))) ||
        (conditionConfig.condition === 'unmatch' && !(conditionConfig.value.some((num) => record[conditionConfig.field].value.includes(num))))) {
        //条件:含む、で条件が含まれている、もしくは条件：含まないで条件が含まれていないとき、結果をtrueにする
        result = true;
      } else {
        //どの条件に当てはまらないとき、結果をfalseにする
        result = false;
      }
    }

    if ((criteria === '1' && result) || (criteria === '0' && !result)) {
      //いずれかの条件を満たして結果がtrue、すべての条件を満たして結果がfalseの時、結果を返す
      return result;
    }
  }

  return result
}