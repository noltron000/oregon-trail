class VoyageLog {
	constructor(entries = []) {
		this.entries = entries.map((entry) => ({...entry}))
	}

	get message() {
		return this.entries.at(-1)?.text
	}

	record(day, text) {
		this.entries.push({day, text})
		this.entries = this.entries.slice(-30)
	}

	serialize() {
		return this.entries.map((entry) => ({...entry}))
	}

	copy() {
		return new VoyageLog(this.serialize())
	}
}

export default VoyageLog
