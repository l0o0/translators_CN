{
	"translatorID": "452132bf-f9c5-4007-b406-ad92c88933b5",
	"label": "National Digital Library of Standards",
	"creator": "Liu8Can",
	"target": "^https?://(www\\.)?ndls\\.org\\.cn/standard/",
	"minVersion": "5.0",
	"maxVersion": "",
	"priority": 100,
	"inRepository": true,
	"translatorType": 4,
	"browserSupport": "gcsibv",
	"lastUpdated": "2026-12-02 16:30:00"
}

/*
	***** BEGIN LICENSE BLOCK *****

	Copyright © 2026 Liu8Can

	This file is part of Zotero.

	Zotero is free software: you can redistribute it and/or modify
	it under the terms of the GNU Affero General Public License as published by
	the Free Software Foundation, either version 3 of the License, or
	(at your option) any later version.

	Zotero is distributed in the hope that it will be useful,
	but WITHOUT ANY WARRANTY; without even the implied warranty of
	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
	GNU Affero General Public License for more details.

	You should have received a copy of the GNU Affero General Public License
	along with Zotero. If not, see <http://www.gnu.org/licenses/>.

	***** END LICENSE BLOCK *****
*/

function detectWeb(doc, url) {
	if (url.includes('/standard/detail/') && doc.querySelector('.info-item-1-title .title')) {
		return 'standard';
	}
	else if (getSearchResults(doc, true)) {
		return 'multiple';
	}
	return false;
}

function getSearchResults(doc, checkOnly) {
	const items = {};
	let found = false;
	const rows = doc.querySelectorAll('.list-item-2-left-body');
	for (const row of rows) {
		const link = row.querySelector('a.title[href*="/standard/detail/"]');
		if (!link) continue;
		const href = link.href;
		const number = ZU.trimInternal(link.textContent);
		const subtitle = ZU.trimInternal(text(row, '.title2'));
		const title = subtitle ? `${number} ${subtitle}` : number;
		if (!href || !title) continue;
		if (checkOnly) return true;
		found = true;
		items[href] = title;
	}
	return found ? items : false;
}

async function doWeb(doc, url) {
	if (detectWeb(doc, url) == 'multiple') {
		const items = await Z.selectItems(getSearchResults(doc, false));
		if (!items) return;
		for (const itemUrl of Object.keys(items)) {
			await scrape(await requestDocument(itemUrl), itemUrl);
		}
	}
	else {
		await scrape(doc, url);
	}
}

async function scrape(doc, url = doc.location.href) {
	const newItem = new Z.Item('standard');
	newItem.url = url;
	newItem.number = ZU.trimInternal(text(doc, '.info-item-1-title .title'));
	newItem.status = ZU.trimInternal(text(doc, '.info-item-1-title .label'));
	newItem.title = ZU.trimInternal(text(doc, '.info-item-1-content-title'));
	const descTitle = ZU.trimInternal(text(doc, '.info-item-1-content-desc'));
	newItem.language = /\p{Unified_Ideograph}/u.test(newItem.title) ? 'zh-CN' : 'en';
	newItem.libraryCatalog = '国家标准馆';

	const extra = [];
	if (descTitle && descTitle != newItem.title) {
		if (newItem.language == 'zh-CN') {
			extra.push(`Original Title: ${descTitle}`);
		}
		else {
			extra.push(`Translated Title: ${descTitle}`);
		}
	}

	// Publish date and implementation date
	const dateRows = doc.querySelectorAll('.info-item-1-info > div');
	for (const row of dateRows) {
		const label = ZU.trimInternal(row.textContent);
		const val = ZU.trimInternal(text(row, 'span'));
		if (!val) continue;
		if (label.startsWith('发布日期')) {
			newItem.date = ZU.strToISO(val);
		}
		else if (label.startsWith('实施日期')) {
			extra.push(`Apply Date: ${ZU.strToISO(val)}`);
		}
	}

	// Structured metadata rows
	const infoMap = {};
	const infoRows = doc.querySelectorAll('.info-text > div');
	for (const row of infoRows) {
		const label = ZU.trimInternal(text(row, '.title')).replace(/[：:]$/, '');
		const value = ZU.trimInternal(text(row, '.text'));
		if (label && value) {
			infoMap[label] = value;
		}
	}

	if (infoMap['发布单位或类别']) {
		newItem.organization = infoMap['发布单位或类别'];
	}
	if (infoMap['归口单位']) {
		newItem.committee = infoMap['归口单位'];
		for (const name of infoMap['归口单位'].split(/[、;；]\s*/)) {
			const clean = ZU.trimInternal(name);
			if (clean) {
				newItem.creators.push({
					lastName: clean,
					creatorType: 'author',
					fieldMode: 1
				});
			}
		}
	}
	else if (infoMap['发布单位或类别']) {
		newItem.creators.push({
			lastName: infoMap['发布单位或类别'],
			creatorType: 'author',
			fieldMode: 1
		});
	}

	if (infoMap['CCS分类']) {
		const ccsMatch = /^[A-Z]\d+/.exec(infoMap['CCS分类']);
		extra.push(`CCS: ${ccsMatch ? ccsMatch[0] : infoMap['CCS分类']}`);
	}
	if (infoMap['ICS分类']) {
		const icsMatch = /^[\d.]+/.exec(infoMap['ICS分类']);
		extra.push(`ICS: ${icsMatch ? icsMatch[0] : infoMap['ICS分类']}`);
	}

	if (extra.length) {
		newItem.extra = extra.join('\n');
	}

	newItem.attachments.push({
		title: 'Snapshot',
		document: doc
	});
	newItem.complete();
}

/** BEGIN TEST CASES **/
var testCases = [
	{
		"type": "web",
		"url": "https://www.ndls.org.cn/standard/detail/523daa4c77f4f2668599a30713c0c76b",
		"items": [
			{
				"itemType": "standard",
				"title": "信息技术 数据质量评价指标",
				"creators": [
					{
						"lastName": "全国信息技术标准化技术委员会",
						"creatorType": "author",
						"fieldMode": 1
					}
				],
				"date": "2026-10-30",
				"committee": "全国信息技术标准化技术委员会",
				"extra": "Original Title: Information technology—Evaluation indicators for data quality\nApply Date: 2027-05-01\nCCS: L70\nICS: 35.240.01",
				"language": "zh-CN",
				"libraryCatalog": "国家标准馆",
				"number": "GB/T 36344-2026",
				"organization": "中国-国家标准",
				"status": "未生效",
				"url": "https://www.ndls.org.cn/standard/detail/523daa4c77f4f2668599a30713c0c76b",
				"attachments": [
					{
						"title": "Snapshot",
						"mimeType": "text/html"
					}
				],
				"tags": [],
				"notes": [],
				"seeAlso": []
			}
		]
	},
	{
		"type": "web",
		"url": "https://www.ndls.org.cn/standard/detail/2ac520b3426d21941d4b8e232271b7cd",
		"items": [
			{
				"itemType": "standard",
				"title": "Information technology — Coded representation of immersive media — Part 24: Conformance and reference software for scene description — Amendment 1: Conformance and reference software for scene description on haptics, augmented reality, avatar integration, interactivity and lighting",
				"creators": [
					{
						"lastName": "ISO/IEC JTC 1/SC 29",
						"creatorType": "author",
						"fieldMode": 1
					}
				],
				"date": "2026-12-01",
				"committee": "ISO/IEC JTC 1/SC 29",
				"extra": "Translated Title: 信息技术 沉浸式媒体的编码表示 第24部分:场景描述的一致性和参考软件 修改1:触觉、增强现实、化身集成、交互性和照明的场景描述的一致性和参考软件",
				"language": "en",
				"libraryCatalog": "国家标准馆",
				"number": "ISO/IEC 23090-24:2025/Amd 1:2026",
				"organization": "国际组织-国际标准化组织",
				"status": "现行",
				"url": "https://www.ndls.org.cn/standard/detail/2ac520b3426d21941d4b8e232271b7cd",
				"attachments": [
					{
						"title": "Snapshot",
						"mimeType": "text/html"
					}
				],
				"tags": [],
				"notes": [],
				"seeAlso": []
			}
		]
	},
	{
		"type": "web",
		"url": "https://www.ndls.org.cn/standard/index?a104=CN-GB&orderBy=-a101",
		"items": "multiple"
	}
]
/** END TEST CASES **/
