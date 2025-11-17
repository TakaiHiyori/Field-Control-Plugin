
import { escapeHtml } from "../common/escapeHtml";

/**
 * 動作条件フィールドが変更されたときに、動作条件の値の入力欄を作成する
 * @param {object} $ jQuery
 * @param {object} $tr 変更された行
 * @param {string} value 変更後のフィールドコード
 * @param {object} resp アプリ内のフィールドの情報
 * @author 髙井
 * 作成日：2025/10/02 ver0.1.2
 * 
 */
export const changeCondition = async ($, $tr, value, resp) => {
    //条件値入力欄を削除
    $tr.find('.condition-value-area').empty();

    /** @type {object} 条件値の選択肢 */
    const $select = $('<select>').attr({ 'multiple': 'multiple', 'class': 'condition-value' })

    if (value === 'loginUser') {
        //動作条件フィールドがログインユーザーの時
        /** @type {object} kintone内のユーザー */
        const users = await kintone.api(kintone.api.url('/v1/users.json', true), 'GET', {});

        for (let i = 0; i < users.users.length; i++) {
            /** @type {object} 選択肢に設定するオプション */
            const $option = $('<option>');
            $option.attr('value', escapeHtml(users.users[i].code));
            $option.text(escapeHtml(users.users[i].name));
            $select.append($option)
        }
        $tr.find('.condition-value-area').append($select)
        $select.select2()
    } else if (value === 'loginOrganization') {
        //動作条件フィールドがログインユーザーの所属している組織の時
        const body = {
            offset: 0
        }

        while (true) {
            /** @type {object} kintoneに登録されている組織 */
            const organizations = await kintone.api(kintone.api.url('/v1/organizations.json', true), 'GET', body);

            for (let i = 0; i < organizations.organizations.length; i++) {
                const organization = organizations.organizations[i]
                /** @type {object} 選択肢に設定するオプション */
                const $option = $('<option>');
                $option.attr('value', escapeHtml(organization.code));

                if (organization.parentCode) {
                    //親の組織がある場合、組織名(親の組織名)にする
                    $option.text(`${escapeHtml(organization.name)}(${organizations.organizations.map((o) => { if (organization.parentCode === o.code) { return escapeHtml(o.name) } }).join('')})`);
                } else {
                    //親の組織がない場合、組織名のみ表示
                    $option.text(escapeHtml(organization.name));
                }
                $select.append($option)
            }

            if (organizations.length !== 100) {
                //取得した組織が100個ではないとき、ループを出る
                break;
            } else {
                //取得した組織が100個のとき、もう100個取得する
                body.offset += 100
            }
        }
        $tr.find('.condition-value-area').append($select)
        $select.select2()
    } else if (value === 'loginGroup') {
        //動作条件フィールドがログインユーザーの所属しているグループの時

        const body = {
            offset: 0
        }

        while (true) {
            /** @type {object} kintoneに登録されているグループ */
            const groups = await kintone.api(kintone.api.url('/v1/groups.json', true), 'GET', body);

            for (let i = 0; i < groups.groups.length; i++) {
                /** @type {object} 選択肢に設定するオプション */
                const $option = $('<option>');
                $option.attr('value', escapeHtml(groups.groups[i].code));
                $option.text(escapeHtml(groups.groups[i].name));
                $select.append($option)
            }

            if (groups.groups.length !== 100) {
                //取得したグループが100個ではないとき、ループを出る
                break;
            } else {
                //取得したグループが100個のとき、もう100個取得する
                body.offset += 100
            }
        }
        $tr.find('.condition-value-area').append($select)
        $select.select2()
    } else if (value !== '') {
        //フィールドが選択されているとき
        /** @type {object} 選択されたフィールドに設定されているオプションの情報 */
        const options = resp.properties[value].options;

        for (const key in options) {
            /** @type {object} 選択肢に設定するオプション */
            const $option = $('<option>');
            $option.attr('value', escapeHtml(options[key].label));
            $option.text(escapeHtml(options[key].label));
            $select.append($option)
        }
        $tr.find('.condition-value-area').append($select)
        $select.select2()
    }
}