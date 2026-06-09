export const createGoogleCalendarEvent = async (accessToken: string, appointment: any) => {
    if (!accessToken) {
        console.error("No access token provided for Google Calendar sync.");
        return;
    }

    const event = {
        summary: `Consulta: ${appointment.procedure} - ${appointment.clientName} (Prof: ${appointment.professional})`,
        location: 'Instituto Hanna Pimentel',
        description: `Procedimento: ${appointment.procedure}\nProfissional: ${appointment.professional}\nCliente: ${appointment.clientName}\nTelefone: ${appointment.clientPhone || ''}`,
        start: {
            dateTime: `${appointment.date}T${appointment.time}:00`,
            timeZone: 'America/Sao_Paulo', // Adjust as needed
        },
        end: {
            dateTime: `${appointment.date}T${appointment.time}:00`, // Default 1 hour duration logic needs to be handled
            timeZone: 'America/Sao_Paulo',
        },
    };

    // Calculate end time (default to 1 hour if not specified)
    // Assuming appointment has duration or just default 1h
    const endDate = new Date(`${appointment.date}T${appointment.time}:00`);
    endDate.setHours(endDate.getHours() + 1);
    const endIso = endDate.toISOString().split('.')[0]; // Simple formatting, but google expects ISO with offset or Z.
    // Better:
    // Google API accepts ISO strings.
    // Let's rely on standard ISO generation.
    
    // Re-construct proper ISO for start/end
    const startDateObj = new Date(`${appointment.date}T${appointment.time}:00`);
    const endDateObj = new Date(startDateObj.getTime() + 60 * 60 * 1000);

    event.start.dateTime = startDateObj.toISOString();
    event.end.dateTime = endDateObj.toISOString();

    try {
        const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(event),
        });

        if (!response.ok) {
            const error = await response.json();
            console.error("Google Calendar API Error:", error);
            throw new Error(`Failed to create event: ${error.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();
        console.log("Event created in Google Calendar:", data.htmlLink);
        return data; // Returns the created event object
    } catch (error) {
        console.error("Error sending to Google Calendar:", error);
        throw error;
    }
};
