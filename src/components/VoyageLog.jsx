const VoyageLog = ({entries}) => (
	<section className='panel voyage-log' aria-labelledby='voyage-log-heading'>
		<header className='panel-heading'>
			<h2 className='section-title' id='voyage-log-heading'>Voyage log</h2>
		</header>
		<ol reversed>
			{entries.slice().reverse().map((entry, index) => (
				<li key={index}>Day {entry.day}: {entry.text}</li>
			))}
		</ol>
	</section>
)

export default VoyageLog
